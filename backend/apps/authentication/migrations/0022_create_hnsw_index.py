from pgvector.django import HnswIndex
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0021_projecttask_archived_projecttask_archived_at_and_more'),
    ]

    operations = [
        migrations.AddIndex(
            model_name='projecttask',
            index=HnswIndex(
                name='task_vector_hnsw_idx',
                fields=['embedding'],
                opclasses=['vector_cosine_ops'],
            ),
        ),
    ]
