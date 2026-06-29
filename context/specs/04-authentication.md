# Functional Specification: Unit 4 — Public Registration & Google OAuth2 Authentication

read `context/AGENTS.md` before starting

## 1. Goal

Implement an independent, public user registration interface alongside a secure Google OAuth2 single-sign-on (SSO) workflow. This extension provides an unauthenticated registration entry point while enabling users to instantiate accounts or authenticate seamlessly using verified Google identities, outputting the standardized dual-token (JSON memory access token + HttpOnly refresh cookie) architecture established in Unit 4.

---

## 2. Design

The interface expands the existing workspace login screen into a cohesive, high-contrast, text-centric registration environment using the system design tokens.

### 2.1 Visual Interface Layout

* **Unified Auth Frame:** A split-tab control engine at `/login` allowing frictionless shifting between "Sign In" and "Create Account".
* **Editorial Branding Rules:** Strict adherence to Light Mode tokens (`color-background: #faf9f5`, `color-surface-container: #efeeea`, and `color-text: #121414`).
* **The "Continue with Google" Element:** A solid, borderless structural button utilizing a low-container backdrop (`#efeeea`) that scales dynamically on interaction. It features an inline monochrome Google vector emblem aligned cleanly with uppercase tracking micro-typography.

### 2.2 OAuth2 Token Lifecycle Flow

```
[Frontend Client] ──► Interacts with Google Auth Library ──► Obtains Google ID Token (JWT)
       │                                                                  │
       ▼                                                                  ▼
Sends ID Token to Backend ◄───────────────────────────────────────────────┘
POST /api/v1/auth/google/
       │
       ├──► 1. Verify token signature via Google API Public Keys
       ├──► 2. Extract profile email & verified attributes
       ├──► 3. Match against User database; auto-create user & default Project if absent
       │
       ▼
[Backend Gateway] ──► Sets "smat_refresh" HttpOnly Cookie + Returns Access JWT in JSON payload

```

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Modify the existing user storage parameters to handle federated social accounts, and safely mount the variables required to talk to Google's verification servers.

1. Append social registration tracking fields to the `User` model by writing a sequential migration file (`backend/apps/authentication/migrations/0003_user_google_id.py`):

```python
from django.db import migrations, models

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0002_projectinvitation'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='google_id',
            field=models.CharField(blank=True, max_length=255, null=True, unique=True, db_index=True),
        ),
    ]

```

2. Register the OAuth credentials securely at the footer of `backend/config/settings.py`:

```python
import os

GOOGLE_OAUTH_CLIENT_ID = os.getenv('GOOGLE_OAUTH_CLIENT_ID', 'your-local-dev-client-id.apps.googleusercontent.com')

```

### 3.2 Native Backend Logic Implementation

Write a dedicated verification service to decode, decrypt, and validate incoming Google ID cryptographic assertions before allowing profile instantiation.

1. Implement the OAuth verification engine inside `backend/apps/authentication/oauth_services.py`:

```python
from django.conf import settings
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from rest_framework.exceptions import AuthenticationFailed

def validate_google_id_token(token_string: str) -> dict:
    """
    Validates an incoming Google JWT token string against Google's public keys.
    """
    try:
        id_info = id_token.verify_oauth2_token(
            token_string, 
            google_requests.Request(), 
            settings.GOOGLE_OAUTH_CLIENT_ID
        )
        
        # Guard: Enforce verified email invariant
        if not id_info.get('email_verified'):
            raise AuthenticationFailed("Google identity profile email remains unverified.")
            
        return id_info
    except Exception as exc:
        raise AuthenticationFailed(f"Cryptographic identity proof verification rejected: {str(exc)}")

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Construct a centralized processing endpoint that handles incoming Google payload items, creates a linked multi-tenant workspace if needed, and returns the authentication state.

1. Build the target authentication handler in `backend/apps/authentication/views.py`:

```python
import uuid
from django.db import transaction
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from apps.authentication.models import User, Project
from apps.authentication.oauth_services import validate_google_id_token
from apps.authentication.auth_utils import set_refresh_cookie

@api_view(['POST'])
@permission_classes([AllowAny])
def google_oauth_authenticate(request):
    """
    Handles both registration and session authentication via verified Google accounts.
    """
    token_string = request.data.get("id_token")
    if not token_string:
        return Response({"detail": "Missing mandatory Google ID Token assertion string."}, status=400)
        
    # Validate token through secure Google verification services
    profile_data = validate_google_id_token(token_string)
    
    google_email = profile_data.get("email")
    google_sub_id = profile_data.get("sub")
    first_name = profile_data.get("given_name", "")
    last_name = profile_data.get("family_name", "")

    with transaction.atomic():
        # Match federated id_token payload against local profiles
        user = User.objects.filter(google_id=google_sub_id).first()
        
        if not user:
            # Check if email is already in use by a password-based user
            if User.objects.filter(email=google_email).exists():
                return Response({"detail": "An account linked with this email address already exists."}, status=400)
            
            # Auto-provision a dedicated isolation Project space for the new public registrant
            new_workspace = Project.objects.create(
                name=f"{first_name}'s Workspace" if first_name else "Personal Workspace"
            )
            
            # Build unified authenticated user profile mapping parameters
            user = User.objects.create_user(
                username=f"google_{google_sub_id[:12]}",
                email=google_email,
                password=str(uuid.uuid4()), # Assign un-guessable high-entropy dummy string
                first_name=first_name,
                last_name=last_name,
                project=new_workspace,
                role='LEADER', # The founding individual maps as workspace administrator
                google_id=google_sub_id
            )

    # Generate standardized dual-token application payload
    refresh = RefreshToken.for_user(user)
    response = Response({
        "access": str(refresh.access_token),
        "user_id": str(user.id),
        "username": user.username,
        "project_id": str(user.project.id) if user.project else None
    }, status=200)
    
    return set_refresh_cookie(response, str(refresh))

```

2. Map routing entry pathways inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import google_oauth_authenticate

urlpatterns = [
    # ... previous routes mapped here
    path('api/v1/auth/google/', google_oauth_authenticate, name='auth_google_callback'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Develop an upgraded auth portal supporting public email registrations alongside Google identity assertions.

1. Implement registration and Google button controls within `frontend/src/app/login/page.tsx`:

```tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ShieldCheck, Mail, Lock, Sparkles } from "lucide-react";

export default function EnhancedSecurityPortal() {
  const router = useRouter();
  const { setSession } = useAuth();
  
  const [authMode, setAuthMode] = useState<"SIGN_IN" | "REGISTER">("SIGN_IN");
  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [uiError, setUiError] = useState<string | null>(null);

  const executingNativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUiError(null);

    const targetEndpoint = authMode === "SIGN_IN" 
      ? "http://localhost:8000/api/v1/auth/token/" 
      : "http://localhost:8000/api/v1/auth/invite/register/"; // Or custom public registration endpoint

    // Map correct structural validation objects
    const payload = authMode === "SIGN_IN" 
      ? { username, password } 
      : { username, email, password, token: "PUBLIC_REGISTRATION" };

    try {
      const response = await fetch(targetEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorBody = await response.json();
        throw new Error(errorBody.detail || "Authentication validation failure.");
      }

      const responseData = await response.json();
      if (authMode === "REGISTER") {
        setAuthMode("SIGN_IN");
        alert("Profile committed successfully. Please authenticate to mount workspace.");
      } else {
        setSession(responseData.access);
        router.push("/dashboard");
      }
    } catch (err: any) {
      setUiError(err.message);
    }
  };

  const executeMockGoogleFlow = async () => {
    setUiError(null);
    try {
      // In a live browser execution frame, this payload is fetched from window.google.accounts.id framework
      const simulatedGoogleJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.simulated_id_token_payload";
      
      const response = await fetch("http://localhost:8000/api/v1/auth/google/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_token: simulatedGoogleJwt })
      });

      if (!response.ok) {
        const errorBody = await response.json();
        throw new Error(errorBody.detail || "Google authentication rejected.");
      }

      const responseData = await response.json();
      setSession(responseData.access);
      router.push("/dashboard");
    } catch (err: any) {
      setUiError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#121414] flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white border border-[#e3e2df] p-8 rounded-none shadow-sm">
        
        {/* View Selection Toggle Subsystem */}
        <div className="flex border-b border-[#e3e2df] mb-6 text-xs font-mono tracking-widest uppercase">
          <button 
            onClick={() => setAuthMode("SIGN_IN")}
            className={`flex-1 pb-3 text-center transition-all ${authMode === "SIGN_IN" ? "border-b-2 border-[#121414] font-bold" : "opacity-40"}`}
          >
            Sign In
          </button>
          <button 
            onClick={() => setAuthMode("REGISTER")}
            className={`flex-1 pb-3 text-center transition-all ${authMode === "REGISTER" ? "border-b-2 border-[#121414] font-bold" : "opacity-40"}`}
          >
            Register
          </button>
        </div>

        {uiError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono mb-4">
            {uiError}
          </div>
        )}

        {/* Federated Social Access Module */}
        <button
          onClick={executeMockGoogleFlow}
          className="w-full bg-[#efeeea] hover:bg-[#e3e2df] text-[#121414] py-3 text-xs font-mono font-bold tracking-widest uppercase mb-4 flex items-center justify-center space-x-2 transition-all duration-150"
        >
          <Sparkles className="w-4 h-4 text-[#121414]" />
          <span>Continue with Google</span>
        </button>

        <div className="relative flex py-2 items-center mb-4">
          <div className="flex-grow border-t border-[#e3e2df]"></div>
          <span className="flex-shrink mx-4 text-[10px] font-mono tracking-widest uppercase opacity-40">OR</span>
          <div className="flex-grow border-t border-[#e3e2df]"></div>
        </div>

        {/* Traditional Credentials Form Grid */}
        <form onSubmit={executingNativeSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold uppercase tracking-wider text-neutral-500 mb-1">Handle Name</label>
            <input 
              type="text" 
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white border border-[#e3e2df] p-2.5 font-mono text-xs focus:outline-none focus:border-[#121414]"
              placeholder="user_handle"
            />
          </div>

          {authMode === "REGISTER" && (
            <div>
              <label className="block font-bold uppercase tracking-wider text-neutral-500 mb-1">Email Coordinates</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-[#e3e2df] p-2.5 font-mono text-xs focus:outline-none focus:border-[#121414]"
                placeholder="identity@domain.com"
              />
            </div>
          )}

          <div>
            <label className="block font-bold uppercase tracking-wider text-neutral-500 mb-1">Secure Passphrase</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-[#e3e2df] p-2.5 font-mono text-xs focus:outline-none focus:border-[#121414]"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#121414] hover:bg-neutral-800 text-white py-3 font-bold tracking-widest uppercase transition-all duration-150 mt-2"
          >
            {authMode === "SIGN_IN" ? "Establish Session Profile" : "Instantiate Fresh Workspace"}
          </button>
        </form>

      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Email Interception Invariants:** If a Google account attempts to authenticate with an email string matching an existing password-based system user profile that lacks a matching `google_id`, the system immediately rejects the transaction with an explicit error response payload (`400 Bad Request`). This mitigates email-spoofing and local takeover vectors.
* **Granular OAuth Exceptions:** Failures parsing authorization assertions via Google API services return clear system exceptions without leaking internal stack properties, defaulting safely back to isolated, unauthenticated parameters.

### 3.6 Manual Verification Check Execution

1. **Apply Dynamic System Schema Migrations:**
```bash
python manage.py migrate authentication

```


2. **Mock Authorization Token Ingestion:** Execute an integrated verification pass via command-line tools to test Google entry parsing layers:
```bash
curl -X POST http://localhost:8000/api/v1/auth/google/ \
  -H "Content-Type: application/json" \
  -d '{"id_token": "simulated_id_token_payload"}'

```


*Verify that signature validation alerts occur properly when using un-encrypted cryptographic dummy payloads.*
3. **Inspect Cookie Mounting Boundaries:** Complete a successful OAuth flow inside the client space, open browser console tools (`F12`), check Application -> Storage -> Cookies, and confirm that `smat_refresh` matches the structural variables (`HttpOnly`, `Secure`, `SameSite=Lax`) registered during Unit 4's deployment.

---

## 4. Dependencies

### 4.1 Backend Engine Extensions

Ensure the following packages are present in your local file definitions inside `backend/requirements.txt`:

* `google-auth==2.29.0` — Official Google validation and cryptographic transport protocol library.
* `requests==2.32.2` — Engine supporting automated public key tracking callbacks.

---

## 5. Verification Checklist

### Public Portal Integrity

* [ ] Navigating to `/login` exposes a functioning tab switcher that modifies the view state between session establishment and account configuration frames.
* [ ] Input field variables refresh properly across view state adjustments without leaking temporary cleartext inputs.

### Federated Social Enforcement

* [ ] Interacting with the "Continue with Google" element launches authorization requests or dispatches the payload context straight to backend verification handlers.
* [ ] Attempting to login via an unverified Google profile triggers an explicit validation failure response.
* [ ] Registering a fresh user via Google automatically assigns a corresponding `Project` relation row, mapping the registrant's authorization role to `LEADER`.
* [ ] Users created via Google OAuth can authenticate again on subsequent attempts without encountering duplicate username errors.