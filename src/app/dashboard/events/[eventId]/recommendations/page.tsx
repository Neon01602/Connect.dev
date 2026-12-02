import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import EventJourney from "../journey-client";
export default async function Page({params}:{params:Promise<{eventId:string}>}){
 const user=await getCurrentUser();if(!user)redirect("/login");
 const {eventId}=await params;return <EventJourney eventId={eventId} stage="recommendations"/>;
}
