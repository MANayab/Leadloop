import Link from "next/link";
import {notFound} from "next/navigation";
import {AppShell} from "../../components/app-shell";
import {getLead} from "@/lib/leads/dal";
import {LeadDetail} from "../../components/lead-detail";
export default async function LeadPage({params}:{params:Promise<{id:string}>}){const {id}=await params;let lead;try{lead=await getLead({id});}catch{notFound();}return <AppShell><Link href="/leads" className="text-sm text-blue-700 underline">← All leads</Link><LeadDetail lead={lead}/></AppShell>}
