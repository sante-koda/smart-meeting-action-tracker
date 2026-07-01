import json
import logging
from django.conf import settings
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from svix.webhooks import Webhook, WebhookVerificationError
from apps.authentication.clerk_auth import get_or_create_user_from_clerk
from apps.authentication.models import User

logger = logging.getLogger(__name__)


@require_POST
@csrf_exempt
def clerk_webhook(request):
    wh_secret = settings.CLERK_WEBHOOK_SECRET
    if not wh_secret:
        logger.warning("CLERK_WEBHOOK_SECRET not configured; webhook verification skipped")
        return HttpResponse("Webhook secret not configured", status=500)

    try:
        payload = request.body
        svix_id = request.headers.get("svix-id")
        svix_timestamp = request.headers.get("svix-timestamp")
        svix_signature = request.headers.get("svix-signature")

        if not all([svix_id, svix_timestamp, svix_signature]):
            logger.warning("Missing Svix headers in webhook request")
            return HttpResponse("Missing required Svix headers", status=400)

        wh = Webhook(wh_secret)
        wh.verify(payload, {
            "svix-id": svix_id,
            "svix-timestamp": svix_timestamp,
            "svix-signature": svix_signature,
        })
    except WebhookVerificationError:
        logger.warning("Clerk webhook signature verification failed")
        return HttpResponse("Invalid webhook signature", status=400)

    try:
        data = json.loads(payload)
    except json.JSONDecodeError:
        return HttpResponse("Invalid JSON payload", status=400)

    event_type = data.get("type")
    event_data = data.get("data", {})

    if event_type == "user.created":
        handle_user_created(event_data)
    elif event_type == "user.updated":
        handle_user_updated(event_data)
    elif event_type == "user.deleted":
        handle_user_deleted(event_data)
    else:
        logger.debug(f"Ignored Clerk webhook event: {event_type}")

    return JsonResponse({"status": "ok"})


def handle_user_created(event_data):
    clerk_user_id = event_data.get("id")
    email = ""
    email_addresses = event_data.get("email_addresses", [])
    if email_addresses:
        email = email_addresses[0].get("email_address", "")

    first_name = event_data.get("first_name", "") or ""
    last_name = event_data.get("last_name", "") or ""
    display_name = f"{first_name} {last_name}".strip() or email
    avatar_url = event_data.get("image_url", "") or ""

    get_or_create_user_from_clerk(
        clerk_user_id=clerk_user_id,
        email=email,
        display_name=display_name,
        avatar_url=avatar_url,
    )
    logger.info(f"User created via Clerk webhook: {clerk_user_id}")


def handle_user_updated(event_data):
    clerk_user_id = event_data.get("id")
    if not clerk_user_id:
        return

    email = ""
    email_addresses = event_data.get("email_addresses", [])
    if email_addresses:
        email = email_addresses[0].get("email_address", "")

    first_name = event_data.get("first_name", "") or ""
    last_name = event_data.get("last_name", "") or ""
    display_name = f"{first_name} {last_name}".strip() or email
    avatar_url = event_data.get("image_url", "") or ""

    get_or_create_user_from_clerk(
        clerk_user_id=clerk_user_id,
        email=email,
        display_name=display_name,
        avatar_url=avatar_url,
    )
    logger.info(f"User updated via Clerk webhook: {clerk_user_id}")


def handle_user_deleted(event_data):
    clerk_user_id = event_data.get("id")
    if not clerk_user_id:
        return

    deleted_count, _ = User.objects.filter(clerk_user_id=clerk_user_id).delete()
    logger.info(f"User deleted via Clerk webhook: {clerk_user_id} (deleted {deleted_count} records)")
