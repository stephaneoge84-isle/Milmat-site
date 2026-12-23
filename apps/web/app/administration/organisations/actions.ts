"use server";
import { redirect } from "next/navigation";
import {
  createOrganization,
  memberRoles,
  organizationTypes,
  setMember,
  setMembershipStatus,
  type MemberRole,
  type OrganizationType,
} from "@/lib/administration";

const PAGE = "/administration/organisations";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

export async function createOrganizationAction(data: FormData) {
  const name = text(data, "name").replace(/\s+/g, " ");
  const type = text(data, "type");
  const legalIdentifier = text(data, "legalIdentifier").replace(/\s/g, "");
  if (name.length < 2 || name.length > 200 || !Object.hasOwn(organizationTypes, type)) redirect(`${PAGE}?message=saisie`);
  if (legalIdentifier && !/^(\d{9}|\d{14})$/.test(legalIdentifier)) redirect(`${PAGE}?message=siret`);
  const result = await createOrganization({ name, type: type as OrganizationType, legalIdentifier: legalIdentifier || null });
  redirect(`${PAGE}?message=${result === "ok" ? "creee" : result}`);
}

export async function setMemberAction(data: FormData) {
  const organizationId = text(data, "organizationId");
  const userId = text(data, "userId");
  const role = text(data, "role");
  if (!UUID.test(organizationId) || !UUID.test(userId) || !Object.hasOwn(memberRoles, role)) redirect(`${PAGE}?message=saisie`);
  const result = await setMember(organizationId, userId, role as MemberRole);
  redirect(`${PAGE}?message=${result === "ok" ? "rattache" : result}`);
}

export async function setMembershipStatusAction(data: FormData) {
  const membershipId = text(data, "membershipId");
  const status = text(data, "status");
  if (!UUID.test(membershipId) || (status !== "active" && status !== "suspended")) redirect(`${PAGE}?message=saisie`);
  const result = await setMembershipStatus(membershipId, status);
  redirect(`${PAGE}?message=${result === "ok" ? status : result}`);
}
