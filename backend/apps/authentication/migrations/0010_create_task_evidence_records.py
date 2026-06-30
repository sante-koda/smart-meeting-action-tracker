from django.db import migrations, models
import django.db.models.deletion
import uuid

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0009_create_task_conflict_records'),
    ]

    operations = [
        migrations.AddField(
            model_name='projecttask',
            name='latest_submission_attempt',
            field=models.IntegerField(default=0, help_text="Monotonically increasing counter for tracking total historical work submissions."),
        ),
        migrations.CreateModel(
            name='TaskEvidenceAttachment',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('submission_attempt', models.IntegerField()),
                ('storage_path', models.CharField(max_length=1024, unique=True)),
                ('original_filename', models.CharField(max_length=255)),
                ('file_size_bytes', models.BigIntegerField()),
                ('uploaded_at', models.DateTimeField(auto_now_add=True)),
                ('uploaded_by', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='submitted_evidences', to='authentication.user')),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='evidence_attachments', to='authentication.projecttask')),
            ],
            options={
                'db_table': 'tasks_evidence_attachment',
                'ordering': ['-submission_attempt'],
                'unique_together': {('task', 'submission_attempt')},
            },
        ),
    ]
