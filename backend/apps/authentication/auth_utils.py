from django.conf import settings

def set_refresh_cookie(response, refresh_token: str):
    response.set_cookie(
        key='smat_refresh',
        value=refresh_token,
        httponly=True,
        secure=not settings.DEBUG,
        samesite='Lax',
        max_age=60 * 60 * 24 * 7,
        path='/api/'
    )
    return response
