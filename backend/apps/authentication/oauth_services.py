import logging
from django.conf import settings
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from rest_framework.exceptions import AuthenticationFailed

logger = logging.getLogger(__name__)

def validate_google_id_token(token_string: str) -> dict:
    try:
        id_info = id_token.verify_oauth2_token(
            token_string,
            google_requests.Request(),
            settings.GOOGLE_OAUTH_CLIENT_ID
        )

        if not id_info.get('email_verified'):
            raise AuthenticationFailed("Google identity profile email remains unverified.")

        return id_info
    except Exception as exc:
        logger.exception("Google ID token verification failed")
        raise AuthenticationFailed("Invalid Google ID token")
