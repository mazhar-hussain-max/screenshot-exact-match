import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { getDoctor, listDoctorBookings, listDoctors } from "./medbridge.functions";

export const doctorsQuery = queryOptions({
  queryKey: ["doctors"],
  queryFn: () => listDoctors(),
});

export const doctorQuery = (id: string) =>
  queryOptions({
    queryKey: ["doctors", id],
    queryFn: async () => {
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
      const result = await getDoctor({ data: { id } });
      if (!result) throw notFound();
      return result;
    },
  });

export const doctorBookingsQuery = (doctorId: string) =>
  queryOptions({
    queryKey: ["bookings", doctorId],
    queryFn: () => listDoctorBookings({ data: { doctorId } }),
  });

export type Doctor = Awaited<ReturnType<typeof listDoctors>>[number];
