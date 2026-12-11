import { route } from "@/lib/http";
import { cancelTransfer } from "@/lib/transfers";

export const PATCH = route(
  async (_request: Request, { params }: RouteContext<"/transfers/[id]/cancel">) => {
    const { id } = await params;
    return Response.json(await cancelTransfer(id));
  },
);
