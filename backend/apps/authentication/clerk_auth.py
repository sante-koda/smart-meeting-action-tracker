import logging
import jwt
import requests
from django.conf import settings
from django.contrib.auth import get_user_model
from cachetools import TTLCache
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

logger = logging.getLogger(__name__)

User = get_user_model()

CLERK_JWKS_CACHE = TTLCache(maxsize=1, ttl=3600)


def get_or_create_user_project_workspace(user):
    from apps.authentication.models import ProjectWorkspace, ProjectMembership
    if user.default_project is not None:
        return user.default_project
    workspace = ProjectWorkspace.objects.create(
        name=f"{user.get_full_name() or user.username}'s Workspace"
    )
    ProjectMembership.objects.create(
        project=workspace,
        user=user,
        role="LEADER"
    )
    user.default_project = workspace
    user.save(update_fields=["default_project", "updated_at"])
    return workspace

def get_clerk_jwks():
    url = f"{settings.CLERK_ISSUER}/.well-known/jwks.json"
    if url in CLERK_JWKS_CACHE:
        return CLERK_JWKS_CACHE[url]
    try:
        resp = requests.get(url, timeout=10)
        resp.raise_for_status()
        jwks = resp.json()
        CLERK_JWKS_CACHE[url] = jwks
        return jwks
    except requests.RequestException as e:
        logger.error(f"Failed to fetch Clerk JWKS: {e}")
        return None


def verify_clerk_jwt(token: str):
    jwks = get_clerk_jwks()
    if not jwks:
        return None

    try:
        header = jwt.get_unverified_header(token)
        kid = header.get("kid")

        public_key = None
        for key in jwks.get("keys", []):
            if key.get("kid") == kid:
                public_key = jwt.algorithms.RSAAlgorithm.from_jwk(key)
                break

        if not public_key:
            logger.warning(f"No matching JWK found for kid: {kid}")
            return None

        payload = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            issuer=settings.CLERK_ISSUER,
            options={"verify_aud": False},
        )
        return payload
    except jwt.ExpiredSignatureError:
        logger.debug("Clerk JWT has expired")
    except jwt.InvalidTokenError as e:
        logger.debug(f"Clerk JWT invalid: {e}")
    return None


class ClerkAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        if not auth_header.startswith("Bearer "):
            return None

        token = auth_header.split(" ", 1)[1]
        payload = verify_clerk_jwt(token)
        if payload is None:
            raise AuthenticationFailed("Invalid or expired token.")

        clerk_user_id = payload.get("sub")
        if not clerk_user_id:
            raise AuthenticationFailed("Token missing subject claim.")

        user = get_or_create_user_from_clerk(
            clerk_user_id=clerk_user_id,
            email=payload.get("email", ""),
        )

        if not user.is_active:
            raise AuthenticationFailed("User account is disabled.")

        return (user, token)


def get_or_create_user_from_clerk(clerk_user_id, email=None, display_name=None, avatar_url=None):
    user = User.objects.filter(clerk_user_id=clerk_user_id).first()
    if user:
        changed = False
        if email and user.email != email:
            user.email = email
            changed = True
        if display_name and user.display_name != display_name:
            user.display_name = display_name
            if not user.first_name and display_name:
                name_parts = display_name.split(" ", 1)
                user.first_name = name_parts[0]
                user.last_name = name_parts[1] if len(name_parts) > 1 else ""
            changed = True
        if avatar_url is not None and user.avatar_url != avatar_url:
            user.avatar_url = avatar_url
            changed = True
        if changed:
            user.save(update_fields=["email", "display_name", "first_name", "last_name", "avatar_url", "updated_at"])
        get_or_create_user_project_workspace(user)
        return user

    user = User.objects.create(
        username=f"clerk_{clerk_user_id[:16]}",
        clerk_user_id=clerk_user_id,
        email=email or "",
        display_name=display_name or "",
        avatar_url=avatar_url or "",
    )
    get_or_create_user_project_workspace(user)
    return user
