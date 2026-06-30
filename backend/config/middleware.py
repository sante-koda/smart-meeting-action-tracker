import logging
from django.conf import settings
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import get_user_model

logger = logging.getLogger(__name__)

User = get_user_model()


class WebAssemblyIsolationMiddleware:
    """
    Appends mandatory Cross-Origin security declarations to allow the frontend
    to instantiate high-performance multi-threaded SharedArrayBuffer processes.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith('/api/v1/media/') or request.path.startswith('/api/v1/grid/'):
            response["Cross-Origin-Opener-Policy"] = "same-origin"
            response["Cross-Origin-Embedder-Policy"] = "require-corp"
        return response


class JWTTokenCookieMiddleware:
    """
    Multi-Tenant Authentication Cookie Extractor.
    Extracts, decodes, and validates JWT tokens from the 'smat_refresh' cookie
    or the 'Authorization' header, attaching the authenticated user to the request.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        access_token = None

        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if auth_header.startswith('Bearer '):
            access_token = auth_header.split(' ')[1]

        if not access_token:
            cookie_token = request.COOKIES.get('smat_access')
            if cookie_token:
                access_token = cookie_token

        if access_token:
            try:
                validated_token = AccessToken(access_token)
                user_id = validated_token.payload.get('user_id')
                if user_id:
                    try:
                        request.user = User.objects.get(id=user_id)
                    except User.DoesNotExist:
                        pass
            except TokenError as e:
                logger.debug(f"JWT cookie token validation failed: {e}")

        response = self.get_response(request)
        return response
