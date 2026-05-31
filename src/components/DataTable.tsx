import { useRef, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import { colors, spacing } from '../styles/design-tokens'

interface DataTableProps {
  headers: string[]
  rows: string[][]
  totalRows: number
}

const ROW_HEIGHT = 36

export function DataTable({ headers, rows, totalRows }: DataTableProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const columns = useMemo<ColumnDef<string[]>[]>(() => {
    if (headers.length === 0) return []
    return headers.map((header, colIndex) => ({
      id: `col-${colIndex}`,
      accessorFn: (row: string[]) => row[colIndex] ?? '',
      header,
      size: 180,
    }))
  }, [headers])

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  const { rows: tableRows } = table.getRowModel()

  const rowVirtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  const totalHeight = rowVirtualizer.getTotalSize()
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0
  const paddingBottom =
    virtualRows.length > 0
      ? totalHeight - virtualRows[virtualRows.length - 1].end
      : 0

  if (headers.length === 0) {
    return (
      <div
        style={{
          padding: spacing.xxl,
          textAlign: 'center',
          color: colors.textSecondary,
        }}
      >
        No data to display
      </div>
    )
  }

  return (
    <div
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: '6px',
        overflow: 'hidden',
        backgroundColor: colors.background,
      }}
    >
      {/* Sticky Header */}
      <div
        style={{
          overflowX: 'auto',
          borderBottom: `1px solid ${colors.border}`,
          backgroundColor: colors.backgroundCard,
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <colgroup>
            {table.getHeaderGroups()[0]?.headers.map(header => (
              <col key={header.id} style={{ width: `${header.getSize()}px` }} />
            ))}
          </colgroup>
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    style={{
                      padding: `10px ${spacing.md}`,
                      textAlign: 'left',
                      fontWeight: 600,
                      fontSize: '13px',
                      color: colors.textPrimary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      borderRight: `1px solid ${colors.border}`,
                    }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
        </table>
      </div>

      {/* Virtualized Body */}
      <div
        ref={containerRef}
        style={{
          height: '480px',
          overflowY: 'auto',
          overflowX: 'auto',
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <colgroup>
            {table.getHeaderGroups()[0]?.headers.map(header => (
              <col key={header.id} style={{ width: `${header.getSize()}px` }} />
            ))}
          </colgroup>
          <tbody>
            {paddingTop > 0 && (
              <tr>
                <td style={{ height: `${paddingTop}px`, padding: 0 }} colSpan={headers.length} />
              </tr>
            )}
            {virtualRows.map(virtualRow => {
              const row = tableRows[virtualRow.index]
              return (
                <tr
                  key={row.id}
                  style={{
                    height: `${ROW_HEIGHT}px`,
                    backgroundColor:
                      virtualRow.index % 2 === 0
                        ? colors.background
                        : colors.backgroundSecondary,
                    transition: 'background-color 100ms',
                  }}
                  onMouseEnter={e => {
                    ;(e.currentTarget as HTMLElement).style.backgroundColor =
                      colors.backgroundCard
                  }}
                  onMouseLeave={e => {
                    ;(e.currentTarget as HTMLElement).style.backgroundColor =
                      virtualRow.index % 2 === 0
                        ? colors.background
                        : colors.backgroundSecondary
                  }}
                >
                  {row.getVisibleCells().map(cell => (
                    <td
                      key={cell.id}
                      style={{
                        padding: `0 ${spacing.md}`,
                        fontSize: '13px',
                        color: colors.textSecondary,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        borderRight: `1px solid ${colors.border}`,
                        height: `${ROW_HEIGHT}px`,
                        verticalAlign: 'middle',
                      }}
                      title={String(cell.getValue() ?? '')}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext()) || (
                        <span style={{ color: colors.textTertiary }}>—</span>
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
            {paddingBottom > 0 && (
              <tr>
                <td
                  style={{ height: `${paddingBottom}px`, padding: 0 }}
                  colSpan={headers.length}
                />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Row count footer */}
      <div
        style={{
          padding: `${spacing.sm} ${spacing.md}`,
          borderTop: `1px solid ${colors.border}`,
          backgroundColor: colors.backgroundCard,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '12px', color: colors.textSecondary }}>
          Showing {rows.length.toLocaleString()} rows
        </span>
        {totalRows > rows.length && (
          <span style={{ fontSize: '12px', color: colors.textTertiary }}>
            {totalRows.toLocaleString()} rows total
          </span>
        )}
      </div>
    </div>
  )
}