import {redirect} from "next/navigation";
import {getOptionalSession,getActiveOrganizationContext} from "@/lib/auth/session";
export default async function HomePage(){
 const session=await getOptionalSession();
 if(!session)redirect("/sign-in");
 let hasOrganization=false;
 try{await getActiveOrganizationContext();hasOrganization=true;}catch{}
 if(hasOrganization)redirect("/leads");
 redirect("/onboarding");
}
