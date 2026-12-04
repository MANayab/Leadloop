"use server";
import { revalidatePath } from "next/cache";
import { archiveLead,createLead,findPossibleDuplicates,getSafeLeadError,listLeads,updateLead } from "./dal";
export async function listLeadsAction(input:unknown){try{return {ok:true as const,data:await listLeads(input)};}catch(e){return {ok:false as const,error:getSafeLeadError(e)};}}
export async function createLeadAction(input:unknown){try{const duplicates=typeof input==="object"&&input!==null&&"phone" in input?await findPossibleDuplicates({phone:String(input.phone??"")}):[];const data=await createLead(input);revalidatePath("/leads");return {ok:true as const,data,duplicates};}catch(e){return {ok:false as const,error:getSafeLeadError(e)};}}
export async function updateLeadAction(input:unknown){try{const data=await updateLead(input);revalidatePath("/leads");return {ok:true as const,data};}catch(e){return {ok:false as const,error:getSafeLeadError(e)};}}
export async function archiveLeadAction(input:unknown){try{const data=await archiveLead(input);revalidatePath("/leads");return {ok:true as const,data};}catch(e){return {ok:false as const,error:getSafeLeadError(e)};}}
