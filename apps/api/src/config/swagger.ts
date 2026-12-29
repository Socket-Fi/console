import { env } from "./env.js";

const securityScheme = {
  type: "http" as const,
  scheme: "bearer",
  bearerFormat: "JWT",
  description: "Enter your JWT access token",
};

const apiErrorSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", example: false },

    error: {
      type: "object",
      properties: {
        code: { type: "string", example: "unauthorized" },
        message: { type: "string", example: "Invalid email or password" },
        details: { nullable: true, type: "string" },
      },
    },
  },
};

const validationErrorSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", example: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string", example: "validation_error" },
        message: { type: "string", example: "Validation failed" },
        details: {
          type: "object",
          example: {
            email: ["Invalid email"],
            password: ["String must contain at least 10 character(s)"],
          },
        },
      },
    },
  },
};

const accountSchema = {
  type: "object",
  properties: {
    id: { type: "string", example: "clxxxi..." },
    email: { type: "string", example: "user@example.com" },
    status: { type: "string", example: "active" },
    onboardingComplete: { type: "boolean", example: false },
    fullName: { type: "string", nullable: true, example: "John Doe" },
    companyName: { type: "string", nullable: true, example: "Acme Inc" },
    description: {
      type: "string",
      nullable: true,
      example: "Developer account",
    },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
};

const projectSchema = {
  type: "object",
  properties: {
    id: { type: "string", example: "clxxxi..." },
    name: { type: "string", example: "My App" },
    identifier: { type: "string", example: "my-app" },
    appType: { type: "string", enum: ["react", "react-native"], deprecated: true, description: "Legacy metadata; does not select SDK support, networks or authentication policy." },
    status: { type: "string", example: "live" },
    description: { type: "string", example: "My SocketFi project" },
    domains: { type: "string", example: "https://example.com" },
    domainList: {
      type: "array",
      items: { type: "string" },
      example: ["https://example.com"],
    },
    paymaster: {
      type: "string",
      nullable: true,
      example: "GBAMDDQIR6VECJ3IFMTOCBEOFES3Q6UH4CEDKBR4R7DTPDOZ2YM446ZV",
      description:
        "Project paymaster public key used for sponsored transaction funding",
    },
    clientId: { type: "string", nullable: true, example: "sf_client_live_xxx" },
    secretLast4: { type: "string", nullable: true, example: "aB3#" },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
};

const createProjectResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", example: true },
    data: {
      type: "object",
      properties: {
        project: { $ref: "#/components/schemas/Project" },
        clientSecret: {
          type: "string",
          example: "sf_secret_live_xxx...",
          description: "Shown once at creation",
        },
      },
    },
  },
};

const credentialResponseSchema = {
  type: "object",
  properties: {
    clientId: { type: "string", example: "sf_client_live_xxx" },
    clientSecret: { type: "string", example: "sf_secret_live_xxx..." },
    secretLast4: { type: "string", example: "aB3#" },
  },
};

const authResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", example: true },
    data: {
      type: "object",
      properties: {
        account: { $ref: "#/components/schemas/Account" },
        accessToken: { type: "string", example: "eyJhbGciOiJIUzI1NiIs..." },
        refreshToken: { type: "string", example: "a1b2c3d4..." },
      },
    },
  },
};

const tokenResponseSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", example: true },
    data: {
      type: "object",
      properties: {
        accessToken: { type: "string", example: "eyJhbGciOiJIUzI1NiIs..." },
        refreshToken: { type: "string", example: "a1b2c3d4..." },
      },
    },
  },
};

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "SocketFi Developer Portal API",
    version: "1.0.0",
    description: `REST API for managing SocketFi developer accounts, projects, and API credentials.

## Authentication

Most endpoints require a Bearer JWT token obtained via \`POST /auth/verify-otp\`.

Set the header:
\`\`\`
Authorization: Bearer <access_token>
\`\`\``,
    license: {
      name: "Apache-2.0",
      url: "https://www.apache.org/licenses/LICENSE-2.0",
    },
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}/api/v1`,
      description: "Local development server",
    },
  ],
  tags: [
    { name: "Health", description: "Service health check" },
    { name: "Auth", description: "Authentication & account management" },
    { name: "Projects", description: "Project & API credential management" },
  ],

  components: {
    securitySchemes: {
      BearerAuth: securityScheme,
    },

    schemas: {
      ErrorResponse: apiErrorSchema,
      ValidationError: validationErrorSchema,
      Account: accountSchema,
      Project: projectSchema,
      ProjectWithSecret: createProjectResponseSchema,
      CredentialResponse: credentialResponseSchema,
      AuthResponse: authResponseSchema,
      TokenResponse: tokenResponseSchema,
    },
  },

  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Check API health",
        description: "Returns the current health status of the service.",
        operationId: "healthCheck",
        responses: {
          "200": {
            description: "Service is healthy",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        status: { type: "string", example: "ok" },
                        service: {
                          type: "string",
                          example: "socketfi-dev-portal-backend",
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },

    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Complete onboarding",
        description:
          "Sets up the authenticated account's profile and marks onboarding as complete. Requires a valid Bearer token (user must be logged in).",
        operationId: "completeOnboarding",
        security: [{ BearerAuth: [] }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  fullName: {
                    type: "string",
                    maxLength: 120,
                    example: "John Doe",
                  },
                  companyName: {
                    type: "string",
                    maxLength: 120,
                    example: "Acme Inc",
                  },
                  description: {
                    type: "string",
                    maxLength: 1000,
                    example: "Developer building on SocketFi",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Onboarding completed successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        account: { $ref: "#/components/schemas/Account" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
          "401": {
            description: "Missing or invalid token",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/auth/send-otp": {
      post: {
        tags: ["Auth"],
        summary: "Send OTP to email",
        description:
          "Sends a 6-digit OTP to the given email. If the account exists, sends login OTP. If not, creates a new account and sends OTP for registration.",
        operationId: "sendOtp",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: {
                  email: {
                    type: "string",
                    format: "email",
                    example: "user@example.com",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "OTP sent successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        isNew: {
                          type: "boolean",
                          example: false,
                          description: "Whether a new account was created",
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
        },
      },
    },

    "/auth/verify-otp": {
      post: {
        tags: ["Auth"],
        summary: "Verify OTP and login",
        description:
          "Verifies the 6-digit OTP and returns an access token, refresh token, and account details. The frontend should check `onboardingComplete` to route to onboarding or main app.",
        operationId: "verifyOtp",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "otp"],
                properties: {
                  email: {
                    type: "string",
                    format: "email",
                    example: "user@example.com",
                  },
                  otp: {
                    type: "string",
                    minLength: 6,
                    maxLength: 6,
                    example: "483291",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "OTP verified, session created",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          "400": {
            description: "Invalid or expired OTP",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/auth/otp/resend": {
      post: {
        tags: ["Auth"],
        summary: "Resend OTP",
        description:
          "Generates and sends a new 6-digit OTP to the email address. The account must already exist (OTP must have been sent at least once).",
        operationId: "resendOtp",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: {
                  email: {
                    type: "string",
                    format: "email",
                    example: "user@example.com",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "OTP resent successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { nullable: true, type: "string", example: null },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
          "401": {
            description: "Account not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Refresh access token",
        description:
          "Exchanges a valid refresh token for a new access token and refresh token (token rotation).",
        operationId: "refreshToken",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["refreshToken"],
                properties: {
                  refreshToken: { type: "string", example: "a1b2c3d4..." },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Tokens refreshed successfully",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TokenResponse" },
              },
            },
          },
          "401": {
            description: "Invalid or expired refresh token",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Logout and revoke refresh token",
        description:
          "Revokes the provided refresh token, preventing further use.",
        operationId: "logout",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["refreshToken"],
                properties: {
                  refreshToken: { type: "string", example: "a1b2c3d4..." },
                },
              },
            },
          },
        },
        responses: {
          "204": { description: "Logout successful, no content" },
        },
      },
    },

    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current account",
        description:
          "Returns the authenticated account's details. Requires a valid Bearer token.",
        operationId: "getMe",
        security: [{ BearerAuth: [] }],
        responses: {
          "200": {
            description: "Account details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        account: { $ref: "#/components/schemas/Account" },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Missing or invalid token",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/projects": {
      get: {
        tags: ["Projects"],
        summary: "List all projects",
        description:
          "Returns all non-archived projects for the authenticated account.",
        operationId: "listProjects",
        security: [{ BearerAuth: [] }],
        responses: {
          "200": {
            description: "List of projects",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        projects: {
                          type: "array",
                          items: { $ref: "#/components/schemas/Project" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },

      post: {
        tags: ["Projects"],
        summary: "Create a new project",
        description:
          "Creates a new project with an auto-generated API credential. The client secret is returned only once.",
        operationId: "createProject",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name"],
                properties: {
                  name: { type: "string", maxLength: 120, example: "My App" },
                  identifier: {
                    type: "string",
                    maxLength: 80,
                    example: "my-app",
                    description: "Legacy input accepted for compatibility. The server always generates a stable, unique identifier from the project name.",
                  },
                  appType: { type: "string", enum: ["react", "react-native"], deprecated: true, description: "Legacy metadata; does not select SDK support, networks or authentication policy." },
                  domains: {
                    oneOf: [
                      { type: "string", example: "https://example.com" },
                      {
                        type: "array",
                        items: { type: "string" },
                        example: [
                          "https://example.com",
                          "https://app.example.com",
                        ],
                      },
                    ],
                    description: "Allowed origin domains",
                  },
                  description: {
                    type: "string",
                    maxLength: 1000,
                    example: "My SocketFi project",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Project created (clientSecret shown once)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ProjectWithSecret" },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "409": {
            description: "Project identifier already exists",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/projects/{projectId}": {
      get: {
        tags: ["Projects"],
        summary: "Get project by ID",
        description:
          "Returns a single project with its domains and active credential details.",
        operationId: "getProject",
        security: [{ BearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "clxxxi...",
          },
        ],
        responses: {
          "200": {
            description: "Project details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        project: { $ref: "#/components/schemas/Project" },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },

      patch: {
        tags: ["Projects"],
        summary: "Update project",
        description:
          "Updates project properties. Domains are replaced atomically.",
        operationId: "updateProject",
        security: [{ BearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "clxxxi...",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: {
                    type: "string",
                    maxLength: 120,
                    example: "My Renamed App",
                  },
                  identifier: {
                    type: "string",
                    maxLength: 80,
                    example: "my-renamed-app",
                  },
                  appType: { type: "string", enum: ["react", "react-native"], deprecated: true, description: "Legacy metadata; does not select SDK support, networks or authentication policy." },
                  domains: {
                    oneOf: [
                      { type: "string", example: "https://example.com" },
                      {
                        type: "array",
                        items: { type: "string" },
                        example: ["https://example.com"],
                      },
                    ],
                  },
                  description: {
                    type: "string",
                    nullable: true,
                    maxLength: 1000,
                    example: "Updated description",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Project updated",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "object",
                      properties: {
                        project: { $ref: "#/components/schemas/Project" },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "409": {
            description: "Identifier already exists",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },

      delete: {
        tags: ["Projects"],
        summary: "Archive project",
        description:
          "Soft-deletes a project by setting its status to ARCHIVED.",
        operationId: "archiveProject",
        security: [{ BearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "clxxxi...",
          },
        ],
        responses: {
          "204": { description: "Project archived, no content" },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/projects/{projectId}/credentials/rotate-secret": {
      post: {
        tags: ["Projects"],
        summary: "Rotate client secret",
        description:
          "Generates a new client secret for the current active credential. The clientId remains unchanged.",
        operationId: "rotateSecret",
        security: [{ BearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "clxxxi...",
          },
        ],
        responses: {
          "200": {
            description: "Secret rotated",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/CredentialResponse" },
                  },
                },
              },
            },
          },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Project or active credential not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/projects/{projectId}/credentials/rotate-keys": {
      post: {
        tags: ["Projects"],
        summary: "Rotate API keys (clientId + secret)",
        description:
          "Revokes all active credentials and creates a brand new credential with a new clientId and client secret.",
        operationId: "rotateKeys",
        security: [{ BearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "clxxxi...",
          },
        ],
        responses: {
          "200": {
            description: "Keys rotated",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/CredentialResponse" },
                  },
                },
              },
            },
          },
          "401": {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
};
