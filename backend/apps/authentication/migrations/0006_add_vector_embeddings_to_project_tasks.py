import pgvector.django
from django.db import migrations, models
from pgvector.django import HnswIndex as HNSWIndex


class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0005_create_project_tasks_and_junction'),
    ]

    operations = [
        migrations.RunSQL(
            sql="CREATE EXTENSION IF NOT EXISTS vector;",
            reverse_sql="DROP EXTENSION IF EXISTS vector;"
        ),
        migrations.AddField(
            model_name='projecttask',
            name='status',
            field=models.CharField(
                max_length=32,
                choices=[('ACTIVE', 'Active'), ('DUPLICATE_HOLD', 'Duplicate Hold'), ('RESOLVED_DISCARDED', 'Resolved Discarded')],
                default='ACTIVE'
            ),
        ),
        migrations.AddField(
            model_name='projecttask',
            name='embedding',
            field=pgvector.django.VectorField(dimensions=384, null=True, blank=True),
        ),
        migrations.AddIndex(
            model_name='projecttask',
            index=HNSWIndex(
                name='task_vector_hnsw_idx',
                fields=['embedding'],
                opclasses=['vector_cosine_ops'],
            ),
        ),
    ]
