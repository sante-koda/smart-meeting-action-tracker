from django.db import migrations, models
import django.db.models.deletion
import uuid

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0008_add_kanban_columns_and_membership_rbac'),
    ]

    operations = [
        migrations.CreateModel(
            name='TaskDuplicateConflict',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('proposed_title', models.CharField(max_length=255)),
                ('proposed_description', models.TextField()),
                ('calculated_cosine_distance', models.FloatField()),
                ('status', models.CharField(choices=[('PENDING', 'Pending Resolution'), ('MERGED', 'Merged Context'), ('OVERRIDDEN', 'Overridden Custom')], default='PENDING', max_length=16)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('existing_task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='conflicts', to='authentication.projecttask')),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='workspace_conflicts', to='authentication.projectworkspace')),
            ],
            options={
                'db_table': 'tasks_duplicate_conflict',
            },
        ),
        migrations.AddField(
            model_name='projecttask',
            name='historical_lineage_tags',
            field=models.JSONField(default=list, help_text="Stores historical transcript line hashes and origin parameters linked to this task item."),
        ),
    ]
