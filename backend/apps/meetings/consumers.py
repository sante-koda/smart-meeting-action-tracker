import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment

logger = logging.getLogger(__name__)


class LiveTranscriptStreamConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.meeting_id = self.scope['url_route']['kwargs']['meeting_id']
        self.room_group_name = f'meeting_{self.meeting_id}'

        meeting = await self.get_meeting(self.meeting_id)
        if not meeting:
            await self.close(code=4004)
            return

        user = self.scope.get('user')
        if user and user.is_authenticated:
            project_id = str(meeting.project_id)
            user_project_id = str(getattr(user, 'project_id', ''))
            if user_project_id != project_id:
                membership_check = await self.check_membership(project_id, user)
                if not membership_check:
                    await self.close(code=4003)
                    return
        else:
            await self.close(code=4001)
            return

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

        segments = await self.get_existing_segments(self.meeting_id)
        for seg in segments:
            await self.send(text_data=json.dumps({
                "segment_id": str(seg['id']),
                "speaker_label": seg['speaker_label'],
                "text": seg['text'],
                "timestamp_start": seg['start_time'],
                "timestamp_end": seg['end_time'],
            }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        pass

    async def transcript_segment(self, event):
        await self.send(text_data=json.dumps({
            "segment_id": event['segment_id'],
            "speaker_label": event['speaker_label'],
            "text": event['text'],
            "timestamp_start": event['timestamp_start'],
            "timestamp_end": event['timestamp_end'],
        }))

    @database_sync_to_async
    def get_meeting(self, meeting_id):
        try:
            return Meeting.objects.get(id=meeting_id)
        except Meeting.DoesNotExist:
            return None

    @database_sync_to_async
    def check_membership(self, project_id, user):
        from apps.authentication.models import ProjectMembership
        return ProjectMembership.objects.filter(
            project_id=project_id,
            user=user
        ).exists()

    @database_sync_to_async
    def get_existing_segments(self, meeting_id):
        return list(
            TranscriptSegment.objects.filter(meeting_id=meeting_id).values(
                'id', 'speaker_label', 'text', 'start_time', 'end_time'
            )
        )
