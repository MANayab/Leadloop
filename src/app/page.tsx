import {redirect} from "next/navigation";
import {getOptionalSession,getActiveOrganizationContext} from "@/lib/auth/session";
export default async function HomePage(){const session=await getOptionalSession();if(!session)redirect("/sign-in");try{await getActiveOrganizationContext();redirect("/leads");}catch{redirect("/onboarding");}}
