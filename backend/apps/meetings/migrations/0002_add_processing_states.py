from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('meetings', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='meeting',
            name='processing_status',
            field=models.CharField(
                max_length=32,
                choices=[
                    ('AWAITING_CONTEXT', 'AWAITING_CONTEXT'),
                    ('PROCESSING', 'PROCESSING'),
                    ('SUCCESS', 'SUCCESS'),
                    ('FAILURE', 'FAILURE')
                ],
                default='AWAITING_CONTEXT',
                db_index=True
            ),
        ),
        migrations.AddField(
            model_name='meeting',
            name='error_log',
            field=models.TextField(blank=True, null=True),
        ),
    ]
