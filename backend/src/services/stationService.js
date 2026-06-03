import { prisma } from "../config/database.js";
import { districtKeyword } from "../utils/productFilters.js";
import { omitUndefined } from "../utils/object.js";

export async function listStations() {
  return prisma.station.findMany({ where: { status: "ACTIVE" }, orderBy: { id: "asc" } });
}

export async function nearbyStations(districtParam) {
  const label = districtKeyword(districtParam || "");
  if (!label) {
    return prisma.station.findMany({
      where: { status: "ACTIVE" },
      orderBy: { id: "asc" },
    });
  }
  return prisma.station.findMany({
    where: { district: label, status: "ACTIVE" },
    orderBy: { id: "asc" },
  });
}

export async function adminCreateStation(body) {
  return prisma.station.create({
    data: {
      name: body.name,
      district: body.district,
      address: body.address,
      latitude: body.latitude,
      longitude: body.longitude,
      freeDelivery: body.freeDelivery ?? true,
      status: body.status || "ACTIVE",
    },
  });
}

export async function adminUpdateStation(id, body) {
  return prisma.station.update({
    where: { id },
    data: omitUndefined({
      name: body.name,
      district: body.district,
      address: body.address,
      latitude: body.latitude,
      longitude: body.longitude,
      freeDelivery: body.freeDelivery,
      status: body.status,
    }),
  });
}

export async function adminDeleteStation(id) {
  await prisma.station.delete({ where: { id } });
}
