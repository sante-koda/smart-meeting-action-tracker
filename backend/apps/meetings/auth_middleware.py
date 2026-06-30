from urllib.parse import parse_qs
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError

User = get_user_model()


@database_sync_to_async
def get_user_from_jwt(token_str):
    try:
        validated_token = AccessToken(token_str)
        user_id = validated_token.payload.get('user_id')
        if user_id:
            return User.objects.get(id=user_id)
    except (TokenError, User.DoesNotExist):
        pass
    return None


class JWTWebSocketAuthMiddleware:
    """
    Authenticates WebSocket connections using JWT tokens from cookies
    or query string parameters. Sets scope['user'] for the consumer.
    """
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        headers = dict(scope.get('headers', []))

        cookies_str = None
        for key, val in headers:
            if key == b'cookie':
                cookies_str = val.decode('utf-8')
                break

        token = None
        if cookies_str:
            cookie_pairs = cookies_str.split(';')
            for pair in cookie_pairs:
                pair = pair.strip()
                if pair.startswith('smat_access='):
                    token = pair[len('smat_access='):]
                    break

        if not token:
            query_string = scope.get('query_string', b'').decode('utf-8')
            params = parse_qs(query_string)
            token_list = params.get('token', [])
            if token_list:
                token = token_list[0]

        user = None
        if token:
            user = await get_user_from_jwt(token)

        scope['user'] = user or AnonymousUser()

        return await self.inner(scope, receive, send)


class AnonymousUser:
    @property
    def is_authenticated(self):
        return False

    @property
    def is_anonymous(self):
        return True
