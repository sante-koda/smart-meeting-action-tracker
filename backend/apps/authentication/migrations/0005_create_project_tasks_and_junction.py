import uuid
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0004_create_transcript_segments'),
        ('meetings', '0002_add_processing_states'),
    ]

    operations = [
        migrations.CreateModel(
            name='ProjectTask',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('title', models.CharField(max_length=255)),
                ('description', models.TextField()),
                ('assignees', models.JSONField(default=list)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('meeting', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='tasks',
                    to='meetings.meeting'
                )),
            ],
        ),
        migrations.CreateModel(
            name='ProjectTaskContextSegment',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('project_task', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='context_mappings',
                    to='authentication.ProjectTask'
                )),
                ('transcript_segment', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='task_mappings',
                    to='authentication.TranscriptSegment'
                )),
            ],
            options={
                'db_table': 'tasks_projecttask_context_segments',
                'unique_together': {('project_task', 'transcript_segment')},
            },
        ),
    ]
