from django.urls import re_path
from apps.meetings.consumers import LiveTranscriptStreamConsumer

websocket_urlpatterns = [
    re_path(
        r'ws/meetings/(?P<meeting_id>[0-9a-f-]+)/stream/$',
        LiveTranscriptStreamConsumer.as_asgi()
    ),
]
