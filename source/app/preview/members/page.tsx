import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { localPreviewAllowed } from "@/lib/preview/config";
import { MemberPreview } from "@/components/community/member-preview";
export const dynamic="force-dynamic";
export default async function Page(){if(!localPreviewAllowed(process.env,(await headers()).get("host")))notFound();return <MemberPreview/>;}
