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
  fillHeight?: boolean  // true = fill parent container, false = fixed 480px
}

const ROW_HEIGHT = 36
const HEADER_HEIGHT = 40
const TABLE_HEIGHT = 480

export function DataTable({ headers, rows, totalRows, fillHeight = false }: DataTableProps) {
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
    overscan: 30,
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  const totalHeight = rowVirtualizer.getTotalSize()

  if (headers.length === 0) {
    return (
      <div style={{ padding: spacing.xxl, textAlign: 'center', color: colors.textSecondary }}>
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
        // When fillHeight, propagate the flex-computed height down to the scroll container.
        // Without an explicit height here, height:100% on the child resolves to auto (= 0).
        ...(fillHeight ? { height: '100%', display: 'flex', flexDirection: 'column' } : {}),
      }}
    >
      {/* Single scrollable container — header is sticky inside it */}
      <div
        ref={containerRef}
        style={{
          height: fillHeight ? '100%' : `${TABLE_HEIGHT}px`,
          overflowY: 'auto',
          overflowX: 'auto',
          willChange: 'transform',
          flex: fillHeight ? 1 : undefined,
          minHeight: 0,
        }}
      >
        <table
          style={{
            width: 'max-content',
            minWidth: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <colgroup>
            {headers.map((_, i) => (
              <col key={i} style={{ width: '180px' }} />
            ))}
          </colgroup>

          {/* Sticky header inside the scroll container */}
          <thead
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 2,
              backgroundColor: colors.backgroundCard,
            }}
          >
            {table.getHeaderGroups().map(headerGroup => (
              <tr
                key={headerGroup.id}
                style={{
                  borderBottom: `1px solid ${colors.border}`,
                  height: `${HEADER_HEIGHT}px`,
                }}
              >
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    style={{
                      padding: `0 ${spacing.md}`,
                      textAlign: 'left',
                      fontWeight: 600,
                      fontSize: '13px',
                      color: colors.textPrimary,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      borderRight: `1px solid ${colors.border}`,
                      height: `${HEADER_HEIGHT}px`,
                      verticalAlign: 'middle',
                    }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          {/* Virtualised body */}
          <tbody>
            {/* top spacer */}
            {virtualRows.length > 0 && virtualRows[0].start > 0 && (
              <tr>
                <td
                  style={{ height: `${virtualRows[0].start}px`, padding: 0 }}
                  colSpan={headers.length}
                />
              </tr>
            )}

            {virtualRows.map(virtualRow => {
              const row = tableRows[virtualRow.index]
              const isEven = virtualRow.index % 2 === 0
              return (
                <tr
                  key={row.id}
                  style={{
                    height: `${ROW_HEIGHT}px`,
                    backgroundColor: isEven ? colors.background : colors.backgroundSecondary,
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = colors.backgroundCard
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.backgroundColor =
                      isEven ? colors.background : colors.backgroundSecondary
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
                      {String(cell.getValue() ?? '') || (
                        <span style={{ color: colors.textTertiary }}>—</span>
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}

            {/* bottom spacer */}
            {virtualRows.length > 0 && (() => {
              const lastRow = virtualRows[virtualRows.length - 1]
              const paddingBottom = totalHeight - lastRow.end
              return paddingBottom > 0 ? (
                <tr>
                  <td style={{ height: `${paddingBottom}px`, padding: 0 }} colSpan={headers.length} />
                </tr>
              ) : null
            })()}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div
        style={{
          padding: `${spacing.sm} ${spacing.md}`,
          borderTop: `1px solid ${colors.border}`,
          backgroundColor: colors.backgroundCard,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: '12px', color: colors.textSecondary }}>
          {rows.length.toLocaleString()} rows loaded
        </span>
        {totalRows > rows.length && (
          <span style={{ fontSize: '12px', color: colors.textTertiary }}>
            {totalRows.toLocaleString()} total
          </span>
        )}
      </div>
    </div>
  )
}