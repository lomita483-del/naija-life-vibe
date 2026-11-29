import { createFileRoute } from "@tanstack/react-router";
import { House3DBuilder } from "@/components/House3DBuilder";
export const Route=createFileRoute("/home")({component:()=> <House3DBuilder/>,head:()=>({meta:[
 {title:"Your Home — Oasis City RP"},
 {name:"description",content:"Manage and furnish your home in Oasis City RP."},
 {property:"og:title",content:"Your Home — Oasis City RP"},
 {property:"og:description",content:"Manage and furnish your home in Oasis City RP."},
 {property:"og:type",content:"website"},
 {name:"twitter:card",content:"summary"},
]})});
