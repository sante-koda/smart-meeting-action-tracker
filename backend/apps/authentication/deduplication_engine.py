import logging
from typing import Optional, Tuple
from django.db import transaction
from pgvector.django import CosineDistance
from sentence_transformers import SentenceTransformer
from apps.authentication.models import ProjectTask, Meeting

logger = logging.getLogger(__name__)

try:
    embedding_transformer_model = SentenceTransformer('all-MiniLM-L6-v2')
except Exception as init_err:
    logger.error(f"Failed to pre-cache transformer vector model architecture weights: {str(init_err)}")
    embedding_transformer_model = None

def generate_task_semantic_vector(text_payload: str) -> list:
    if not text_payload or embedding_transformer_model is None:
        raise ValueError("Vector embedding engine is offline or task description details are empty.")
    
    normalized_text = text_payload.strip().replace("\n", " ")
    vector_embeddings_array = embedding_transformer_model.encode(normalized_text, convert_to_numpy=True)
    return vector_embeddings_array.tolist()

def evaluate_and_persist_agile_task(
    meeting_id_str: str, 
    title: str, 
    description: str, 
    assignees: list
) -> Tuple[ProjectTask, bool]:
    logger.info(f"Analyzing incoming candidate agile entry: '{title}' within scope context.")
    compiled_task_context_string = f"Task Title: {title}. Task Scope Details: {description}"
    
    computed_vector_coordinates = generate_task_semantic_vector(compiled_task_context_string)
    
    is_duplicate_collision_detected = False
    assigned_operational_status = 'ACTIVE'

    try:
        meeting = Meeting.objects.get(id=meeting_id_str)
        
        with transaction.atomic():
            closest_match_query = ProjectTask.objects.filter(
                meeting__id=meeting_id_str,
                status='ACTIVE',
                embedding__isnull=False
            ).annotate(
                calculated_distance=CosineDistance('embedding', computed_vector_coordinates)
            ).order_by('calculated_distance').first()

            if closest_match_query is not None:
                distance_metric = closest_match_query.calculated_distance
                logger.info(f"Closest match distance identified: {distance_metric} against ID: {closest_match_query.id}")
                
                if distance_metric < 0.15:
                    logger.warning(f"Deduplication pipeline collision matched! Redirection hold triggered for item: {title}")
                    is_duplicate_collision_detected = True
                    assigned_operational_status = 'DUPLICATE_HOLD'

            constructed_task_record = ProjectTask.objects.create(
                meeting=meeting,
                title=title,
                description=description,
                assignees=assignees,
                status=assigned_operational_status,
                embedding=computed_vector_coordinates
            )
            
            return constructed_task_record, is_duplicate_collision_detected

    except Exception as pipeline_exception:
        logger.error(f"Pipeline transaction aborted due to execution processing exception rules: {str(pipeline_exception)}")
        raise pipeline_exception
