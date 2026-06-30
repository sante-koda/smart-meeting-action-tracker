import uuid
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0003_remove_user_google_id'),
    ]

    operations = [
        migrations.CreateModel(
            name='TranscriptSegment',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('start_time', models.FloatField(db_index=True)),
                ('end_time', models.FloatField()),
                ('speaker_label', models.CharField(default='SPEAKER_UNKNOWN', max_length=64)),
                ('text', models.TextField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('meeting', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='transcript_segments',
                    to='meetings.meeting'
                )),
            ],
            options={
                'ordering': ['start_time'],
            },
        ),
    ]
