import os
from pathlib import Path
import environ
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(DEBUG=(bool, False))
environ.Env.read_env(os.path.join(BASE_DIR, '.env'))

DEBUG = env('DEBUG')
SECRET_KEY = env('SECRET_KEY')

CELERY_ENABLED = env.bool('CELERY_ENABLED', default=True)

for required_var in ['DATABASE_URL', 'SECRET_KEY', 'GOOGLE_OAUTH_CLIENT_ID']:
    if not os.environ.get(required_var) and not env.str(required_var, default=''):
        raise ImproperlyConfigured(
            f"CRITICAL CONFIGURATION ERROR: The required environment variable '{required_var}' "
            f"is missing from the local configuration sheet. Ensure native services are configured on localhost."
        )

DATABASES = {
    'default': env.db('DATABASE_URL')
}

if CELERY_ENABLED:
    for required_var in ['REDIS_URL']:
        if not os.environ.get(required_var) and not env.str(required_var, default=''):
            raise ImproperlyConfigured(
                f"CRITICAL CONFIGURATION ERROR: The required environment variable '{required_var}' "
                f"is missing from the local configuration sheet. Ensure native services are configured on localhost."
            )

ALLOWED_HOSTS = env.list('ALLOWED_HOSTS', default=['localhost', '127.0.0.1'])

AUTH_USER_MODEL = 'authentication.User'

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'channels',
    'apps.authentication',
    'apps.meetings',
    'apps.tasks',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'config.middleware.WebAssemblyIsolationMiddleware',
    'config.middleware.JWTTokenCookieMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'
ASGI_APPLICATION = 'config.asgi.application'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = 'static/'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

if CELERY_ENABLED:
    # Celery Infrastructure Settings
    CELERY_BROKER_URL = os.getenv('CELERY_BROKER_URL', 'redis://127.0.0.1:6379/0')
    CELERY_RESULT_BACKEND = os.getenv('CELERY_RESULT_BACKEND', 'redis://127.0.0.1:6379/0')
    CELERY_ACCEPT_CONTENT = ['json']
    CELERY_TASK_SERIALIZER = 'json'
    CELERY_RESULT_SERIALIZER = 'json'
    CELERY_TIMEZONE = 'UTC'
    CELERY_TASK_TRACK_STARTED = True
    CELERY_TASK_TIME_LIMIT = 900 # Hard ceiling execution cut-off boundary limit of 15 minutes

    # Channels / WebSocket Redis Channel Layer Configuration
    CHANNEL_LAYERS = {
        'default': {
            'BACKEND': 'channels_redis.core.RedisChannelLayer',
            'CONFIG': {
                'hosts': [os.getenv('REDIS_URL', 'redis://127.0.0.1:6379/0')],
            },
        },
    }

GOOGLE_OAUTH_CLIENT_ID = env('GOOGLE_OAUTH_CLIENT_ID')

# Supabase S3-Compatible Object Storage Configuration
SUPABASE_STORAGE_S3_ENDPOINT = env('SUPABASE_STORAGE_S3_ENDPOINT', default='')
SUPABASE_STORAGE_ACCESS_KEY = env('SUPABASE_STORAGE_ACCESS_KEY', default='')
SUPABASE_STORAGE_SECRET_KEY = env('SUPABASE_STORAGE_SECRET_KEY', default='')
SUPABASE_STORAGE_REGION = env('SUPABASE_STORAGE_REGION', default='')
SUPABASE_STORAGE_BUCKET_NAME = env('SUPABASE_STORAGE_BUCKET_NAME', default='')
SUPABASE_STORAGE_PUBLIC_URL = env('SUPABASE_STORAGE_PUBLIC_URL', default='')
