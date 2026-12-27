ALTER TABLE "applications" ADD CONSTRAINT "applications_invitation_binding_unique" UNIQUE("id","user_id","email");
--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_application_identity_fk" FOREIGN KEY ("application_id","user_id","target_email") REFERENCES "public"."applications"("id","user_id","email") ON DELETE cascade ON UPDATE no action;
