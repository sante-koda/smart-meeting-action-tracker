import logging
import os
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

logger = logging.getLogger(__name__)


def send_invitation_email(to_email: str, inviter_name: str, project_name: str, token: str) -> bool:
    api_key = os.getenv('SENDGRID_API_KEY', '')
    from_email = os.getenv('SENDGRID_FROM_EMAIL', 'noreply@smat.app')

    if not api_key:
        logger.warning("SENDGRID_API_KEY not set; skipping email send")
        return False

    base_url = os.getenv('INVITE_BASE_URL', 'http://localhost:3000')
    accept_url = f"{base_url}/join?token={token}"

    html_content = f"""
    <div style="font-family: Inter, -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
        <div style="font-size: 24px; font-weight: 700; color: #0b1c30; margin-bottom: 24px;">SMAT</div>
        <h1 style="font-size: 20px; font-weight: 600; color: #0b1c30; margin: 0 0 8px;">You're invited to join a workspace</h1>
        <p style="color: #434655; font-size: 14px; line-height: 1.6;">
            <strong>{inviter_name}</strong> has invited you to join the <strong>{project_name}</strong> workspace on SMAT.
        </p>
        <a href="{accept_url}" style="display: inline-block; margin: 24px 0; padding: 12px 24px; background-color: #2563eb; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; border-radius: 8px;">
            Accept Invitation
        </a>
        <p style="color: #737686; font-size: 12px; line-height: 1.5;">
            This invitation expires in 7 days. If you did not expect this invitation, you can ignore this email.
        </p>
    </div>
    """

    message = Mail(
        from_email=from_email,
        to_emails=to_email,
        subject=f"You've been invited to {project_name} on SMAT",
        html_content=html_content,
    )

    try:
        sg = SendGridAPIClient(api_key)
        response = sg.send(message)
        logger.info(f"Invitation email sent to {to_email} — status {response.status_code}")
        return response.status_code in (200, 201, 202)
    except Exception:
        logger.exception(f"Failed to send invitation email to {to_email}")
        return False


def send_notification_email(to_email: str, subject: str, html_body: str) -> bool:
    api_key = os.getenv('SENDGRID_API_KEY', '')
    from_email = os.getenv('SENDGRID_FROM_EMAIL', 'noreply@smat.app')

    if not api_key:
        logger.warning("SENDGRID_API_KEY not set; skipping notification email")
        return False

    message = Mail(
        from_email=from_email,
        to_emails=to_email,
        subject=subject,
        html_content=html_body,
    )

    try:
        sg = SendGridAPIClient(api_key)
        response = sg.send(message)
        logger.info(f"Notification email sent to {to_email} — status {response.status_code}")
        return response.status_code in (200, 201, 202)
    except Exception:
        logger.exception(f"Failed to send notification email to {to_email}")
        return False
