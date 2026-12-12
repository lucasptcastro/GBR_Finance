import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { StockItemRow, StockMovementRow } from "../_data/get-stock";
import { StockItemTableRow } from "./stock-item-row";

interface StockTableProps {
  items: StockItemRow[];
  movementsByItem: Record<string, StockMovementRow[]>;
}

export function StockTable({ items, movementsByItem }: StockTableProps) {
  return (
    <div className="overflow-hidden rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Unidade</TableHead>
            <TableHead className="text-right">Quantidade</TableHead>
            <TableHead className="text-right">Valor unitário</TableHead>
            <TableHead className="text-right">Valor total</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="text-muted-foreground h-24 text-center"
              >
                Nenhum item cadastrado.
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <StockItemTableRow
                key={item.id}
                item={item}
                movements={movementsByItem[item.id] ?? []}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
