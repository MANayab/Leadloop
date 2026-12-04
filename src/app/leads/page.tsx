import {redirect} from "next/navigation";
import {AppShell} from "../components/app-shell";
import {LeadsWorkspace} from "../components/leads-workspace";
import {listLeads} from "@/lib/leads/dal";
export default async function LeadsPage(){let initial;try{initial=await listLeads({limit:20});}catch{redirect("/onboarding");}return <AppShell active="leads"><LeadsWorkspace initial={initial}/></AppShell>}
