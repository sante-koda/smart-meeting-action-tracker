import logging
from django.conf import settings
from django.contrib.auth import get_user_model

logger = logging.getLogger(__name__)

User = get_user_model()


class WebAssemblyIsolationMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith('/api/v1/media/') or request.path.startswith('/api/v1/grid/'):
            response["Cross-Origin-Opener-Policy"] = "same-origin"
            response["Cross-Origin-Embedder-Policy"] = "require-corp"
        return response


class ClerkJWTAuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not request.user.is_authenticated:
            auth_header = request.META.get('HTTP_AUTHORIZATION', '')
            if auth_header.startswith('Bearer '):
                from apps.authentication.clerk_auth import verify_clerk_jwt
                token = auth_header.split(' ', 1)[1]
                payload = verify_clerk_jwt(token)
                if payload:
                    clerk_user_id = payload.get('sub')
                    if clerk_user_id:
                        try:
                            request.user = User.objects.get(clerk_user_id=clerk_user_id)
                        except User.DoesNotExist:
                            logger.debug(f"No local user for Clerk ID: {clerk_user_id}")

        response = self.get_response(request)
        return response
