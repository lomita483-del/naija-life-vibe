import { createFileRoute } from "@tanstack/react-router";
import { House3DBuilder } from "@/components/House3DBuilder";
export const Route=createFileRoute("/home")({component:()=> <House3DBuilder/>});
