from rest_framework import serializers
from apps.authentication.models import Notification, NotificationPreference, User, ProjectWorkspace


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'project', 'notification_type', 'title', 'message', 'link', 'is_read', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = ['email_notifications', 'in_app_notifications', 'browser_notifications', 'daily_digest', 'weekly_summary', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'display_name', 'avatar_url',
            'bio', 'timezone', 'preferred_language', 'theme',
            'role', 'default_project', 'updated_at',
        ]
        read_only_fields = ['id', 'username', 'email', 'role', 'updated_at']


class UserPreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['theme', 'default_project', 'preferred_language', 'timezone']
