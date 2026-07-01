from django.db import migrations
from pgvector.django import HnswIndex


class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0018_remove_projecttask_task_vector_hnsw_idx_and_more'),
    ]

    operations = [
        migrations.RunSQL(
            sql="DROP INDEX IF EXISTS task_vector_hnsw_idx CASCADE",
            reverse_sql="",
        ),
        migrations.AddIndex(
            model_name='projecttask',
            index=HnswIndex(
                name='task_vector_hnsw_idx',
                fields=['embedding'],
                opclasses=['vector_cosine_ops'],
            ),
        ),
        migrations.RemoveIndex(
            model_name='projecttask',
            name='task_vector_hnsw_idx',
        ),
    ]
