export interface UploadAudioResponse {
  meeting_id: string;
  title: string;
  processing_status: string;
  audio_storage_path: string;
}

export interface NotificationItem {
  id: string;
  user: string;
  project: string | null;
  notification_type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPreferenceData {
  email_notifications: boolean;
  in_app_notifications: boolean;
  browser_notifications: boolean;
  daily_digest: boolean;
  weekly_summary: boolean;
  created_at: string;
  updated_at: string;
}

async function authHeaders(getToken?: () => Promise<string | null>): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (getToken) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchNotifications(
  projectId?: string,
  page?: number,
  getToken?: () => Promise<string | null>
): Promise<NotificationItem[]> {
  const params = new URLSearchParams();
  if (projectId) params.set("project_id", projectId);
  if (page) params.set("page", String(page));
  const res = await fetch(`/api/v1/notifications/?${params.toString()}`, {
    headers: await authHeaders(getToken),
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch notifications");
  return res.json();
}

export async function fetchUnreadCount(getToken?: () => Promise<string | null>): Promise<number> {
  const res = await fetch("/api/v1/notifications/unread-count/", {
    headers: await authHeaders(getToken),
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch unread count");
  const data = await res.json();
  return data.unread_count;
}

export async function markNotificationRead(id: string, getToken?: () => Promise<string | null>): Promise<void> {
  await fetch(`/api/v1/notifications/${id}/read/`, {
    method: "PATCH",
    headers: await authHeaders(getToken),
    credentials: "include",
  });
}

export async function markAllNotificationsRead(getToken?: () => Promise<string | null>): Promise<void> {
  await fetch("/api/v1/notifications/mark-all-read/", {
    method: "POST",
    headers: await authHeaders(getToken),
    credentials: "include",
  });
}

export async function deleteNotification(id: string, getToken?: () => Promise<string | null>): Promise<void> {
  await fetch(`/api/v1/notifications/${id}/`, {
    method: "DELETE",
    headers: await authHeaders(getToken),
    credentials: "include",
  });
}

export async function fetchNotificationPreferences(getToken?: () => Promise<string | null>): Promise<NotificationPreferenceData> {
  const res = await fetch("/api/v1/notifications/preferences/", {
    headers: await authHeaders(getToken),
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch notification preferences");
  return res.json();
}

export async function updateNotificationPreferences(
  data: Partial<NotificationPreferenceData>,
  getToken?: () => Promise<string | null>
): Promise<NotificationPreferenceData> {
  const res = await fetch("/api/v1/notifications/preferences/", {
    method: "PUT",
    headers: await authHeaders(getToken),
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update notification preferences");
  return res.json();
}

export async function fetchActivityFeed(projectId?: string, getToken?: () => Promise<string | null>): Promise<NotificationItem[]> {
  const params = new URLSearchParams();
  if (projectId) params.set("project_id", projectId);
  const res = await fetch(`/api/v1/activity-feed/?${params.toString()}`, {
    headers: await authHeaders(getToken),
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch activity feed");
  return res.json();
}

export async function uploadAudio(
  audioBlob: Blob,
  title: string,
  getToken: () => Promise<string | null>
): Promise<UploadAudioResponse> {
  const token = await getToken();

  const formData = new FormData();
  formData.append("audio_file", audioBlob, `${title.replace(/\s+/g, "_")}.mp3`);
  formData.append("title", title);

  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch("/api/v1/media/upload-audio/", {
    method: "POST",
    body: formData,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Upload failed" }));
    throw new Error(error.error || `Upload failed with status ${response.status}`);
  }

  return response.json();
}

export interface UserProfileData {
  id: string;
  username: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string;
  timezone: string;
  preferred_language: string;
  theme: string;
  role: string;
  default_project: string | null;
  updated_at: string;
}

export interface UserPreferencesData {
  theme: string;
  default_project: string | null;
  preferred_language: string;
  timezone: string;
}

export async function fetchUserProfile(getToken?: () => Promise<string | null>): Promise<UserProfileData> {
  const res = await fetch("/api/v1/profile/", {
    headers: await authHeaders(getToken),
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch profile");
  return res.json();
}

export async function updateUserProfile(
  data: Partial<UserProfileData>,
  getToken?: () => Promise<string | null>
): Promise<UserProfileData> {
  const res = await fetch("/api/v1/profile/", {
    method: "PUT",
    headers: await authHeaders(getToken),
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update profile");
  return res.json();
}

export async function fetchUserPreferences(getToken?: () => Promise<string | null>): Promise<UserPreferencesData> {
  const res = await fetch("/api/v1/profile/preferences/", {
    headers: await authHeaders(getToken),
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch preferences");
  return res.json();
}

export async function updateUserPreferences(
  data: Partial<UserPreferencesData>,
  getToken?: () => Promise<string | null>
): Promise<UserPreferencesData> {
  const res = await fetch("/api/v1/profile/preferences/", {
    method: "PUT",
    headers: await authHeaders(getToken),
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update preferences");
  return res.json();
}
