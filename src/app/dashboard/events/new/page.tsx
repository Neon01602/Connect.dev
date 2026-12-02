import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import EventBuilder from "./event-builder";
export default async function NewEventPage(){const user=await getCurrentUser();if(!user)redirect("/login");return <EventBuilder/>;}
