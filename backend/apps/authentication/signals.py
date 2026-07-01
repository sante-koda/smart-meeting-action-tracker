import re
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Notification, NotificationPreference, ProjectMembership, ProjectTask, ProjectInvitation, TranscriptSegment, User, AuditLog
from .email_service import send_notification_email

logger = logging.getLogger(__name__)

MENTION_RE = re.compile(r'@(\w+)')


def create_notification(user, notification_type, title, message, project=None, link=None):
    notification = Notification.objects.create(
        user=user,
        project=project,
        notification_type=notification_type,
        title=title,
        message=message,
        link=link,
    )
    try:
        prefs = NotificationPreference.objects.get(user=user)
        if prefs.email_notifications:
            send_notification_email(
                to_email=user.email,
                subject=title,
                html_body=f"<p>{message}</p>",
            )
    except NotificationPreference.DoesNotExist:
        pass
    return notification


def log_audit(user, action, entity_type, entity_id=None, project=None, description="", metadata=None):
    AuditLog.objects.create(
        user=user,
        project=project,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id else None,
        description=description,
        metadata=metadata or {},
    )


def parse_mentions(text: str, project, exclude_user=None):
    if not text:
        return
    usernames = set(MENTION_RE.findall(text))
    if not usernames:
        return
    mentioned = User.objects.filter(
        username__in=usernames,
        project_roles__project=project,
    ).exclude(id=exclude_user.id if exclude_user else None).distinct()
    for user in mentioned:
        create_notification(
            user=user,
            notification_type='MENTION',
            title='You were mentioned',
            message=f"You were mentioned in '{project.name}'.",
            project=project,
        )


@receiver(post_save, sender=ProjectTask)
def audit_task_changes(sender, instance, created, **kwargs):
    action = 'CREATE' if created else 'UPDATE'
    log_audit(
        user=None,
        action=action,
        entity_type='ProjectTask',
        entity_id=instance.id,
        project=instance.project,
        description=f"Task {'created' if created else 'updated'}: {instance.title}",
    )


@receiver(post_save, sender=ProjectMembership)
def audit_membership_changes(sender, instance, created, **kwargs):
    if created:
        log_audit(
            user=instance.user,
            action='CREATE',
            entity_type='ProjectMembership',
            entity_id=instance.id,
            project=instance.project,
            description=f"Member {instance.user.email} joined project",
        )


@receiver(post_save, sender=ProjectTask)
def notify_task_assigned(sender, instance, created, **kwargs):
    if instance.assignees:
        parse_mentions(f"{instance.title} {instance.description}", instance.project)
        for assignee_id in instance.assignees:
            try:
                assignee = User.objects.get(id=assignee_id)
                create_notification(
                    user=assignee,
                    notification_type='TASK_ASSIGNED',
                    title='Task Assigned',
                    message=f"You have been assigned task: {instance.title}",
                    project=instance.project,
                    link=f"/dashboard/agile-board?task={instance.id}",
                )
            except User.DoesNotExist:
                pass


@receiver(post_save, sender=TranscriptSegment)
def notify_transcript_mention(sender, instance, created, **kwargs):
    if created:
        parse_mentions(instance.text, instance.meeting.project)


@receiver(post_save, sender=ProjectMembership)
def notify_member_joined(sender, instance, created, **kwargs):
    if not created:
        return
    members = ProjectMembership.objects.filter(project=instance.project).exclude(user=instance.user)
    for member in members:
        create_notification(
            user=member.user,
            notification_type='MEMBER_JOINED',
            title='New Member Joined',
            message=f"{instance.user.email} has joined the workspace.",
            project=instance.project,
            link="/dashboard/members",
        )


@receiver(post_save, sender=ProjectInvitation)
def notify_invitation_sent(sender, instance, created, **kwargs):
    if not created:
        return
    leader_memberships = ProjectMembership.objects.filter(
        project=instance.project, role='LEADER'
    ).select_related('user')
    for membership in leader_memberships:
        create_notification(
            user=membership.user,
            notification_type='INVITATION_SENT',
            title='Invitation Sent',
            message=f"Invitation sent to {instance.email} for {instance.project.name}.",
            project=instance.project,
            link="/dashboard/members",
        )


def _connect_meeting_audit():
    from django.db.models.signals import post_save as ps
    from django.dispatch import receiver as rec
    from apps.meetings.models import Meeting as Mtg

    @rec(ps, sender=Mtg, weak=False)
    def _audit_meeting(sender, instance, created, **kwargs):
        action = 'CREATE' if created else 'UPDATE'
        if not created and instance.processing_status in ('SUCCESS', 'FAILURE'):
            action = 'PROCESS'
        project = instance.project
        from apps.authentication.models import ProjectWorkspace
        if not isinstance(project, ProjectWorkspace):
            project = ProjectWorkspace.objects.filter(id=project.id).first()
        log_audit(
            user=None,
            action=action,
            entity_type='Meeting',
            entity_id=instance.id,
            project=project,
            description=f"Meeting {'created' if created else 'processed'}: {instance.title}",
            metadata={'processing_status': instance.processing_status} if not created else {},
        )


_connect_meeting_audit()
