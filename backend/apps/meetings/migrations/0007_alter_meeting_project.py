from django.db import migrations, models
import django.db.models.deletion


def migrate_legacy_project_refs(apps, schema_editor):
    ProjectWorkspace = apps.get_model('authentication', 'ProjectWorkspace')
    Meeting = apps.get_model('meetings', 'Meeting')
    db_alias = schema_editor.connection.alias
    existing = set(ProjectWorkspace.objects.using(db_alias).values_list('id', flat=True))
    for meeting in Meeting.objects.using(db_alias).only('project_id').iterator():
        if meeting.project_id not in existing:
            ProjectWorkspace.objects.using(db_alias).get_or_create(
                id=meeting.project_id,
                defaults={'name': f'Migrated Workspace {meeting.project_id}'}
            )
            existing.add(meeting.project_id)


class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0008_add_kanban_columns_and_membership_rbac'),
        ('meetings', '0006_meeting_archived_meeting_archived_at'),
    ]

    operations = [
        migrations.RunPython(migrate_legacy_project_refs, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='meeting',
            name='project',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='meetings', to='authentication.projectworkspace'),
        ),
    ]
