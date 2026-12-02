'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  FileSpreadsheet,
  FileText,
  Filter,
  Printer,
  RefreshCw,
} from 'lucide-react';

interface OrderReportRow {
  id: string;
  customer_name: string;
  customer_doc?: string;
  order_type: 'MESA' | 'DOMICILIO';
  table_or_address: string;
  items: {
    name: string;
    quantity: number;
    finalPrice: number;
  }[];
  total: number;
  status: string;
  waiter_name?: string;
  invoice_series?: string;
  invoice_number?: string;
  payment_method?: string;
  created_at: string;
}

type ReportType =
  | 'VENTAS_DIARIAS'
  | 'VENTAS_FACTURAS'
  | 'VENTAS_MENSAJEROS'
  | 'CIERRE_CAJA'
  | 'RANKING_ARTICULOS'
  | 'RANKING_VENDEDORES';

export default function AdminInformes() {
  const [orders, setOrders] = useState<OrderReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  const todayIso = new Date().toISOString().split('T')[0];
  const [reportType, setReportType] = useState<ReportType>('VENTAS_DIARIAS');
  const [resolutionFilter, setResolutionFilter] = useState<string>('TODAS');
  const [dateFrom, setDateFrom] = useState<string>(todayIso);
  const [dateTo, setDateTo] = useState<string>(todayIso);
  const [terceroQuery, setTerceroQuery] = useState<string>('');
  const [previewInvoice, setPreviewInvoice] = useState<OrderReportRow | null>(
    null
  );

  const loadOrdersReport = async () => {
    setLoading(true);
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('is_cancelled', false)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setOrders(data as OrderReportRow[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrdersReport();
  }, []);
  const formatCOP = (val: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val);

  const numberToWordsCOP = (amount: number): string => {
    const rounded = Math.round(amount);
    return `${rounded.toLocaleString('es-CO')} PESOS M/CTE`;
  };

  const filteredOrders = orders.filter((ord) => {
    const orderDate = ord.created_at ? ord.created_at.slice(0, 10) : '';
    if (dateFrom && orderDate < dateFrom) return false;
    if (dateTo && orderDate > dateTo) return false;

    const series = (ord.invoice_series || 'POSC').toUpperCase();
    if (resolutionFilter !== 'TODAS' && series !== resolutionFilter) {
      return false;
    }

    if (
      reportType === 'VENTAS_MENSAJEROS' &&
      ord.order_type !== 'DOMICILIO'
    ) {
      return false;
    }

    if (terceroQuery.trim()) {
      const q = terceroQuery.toLowerCase();
      const nameMatch = (ord.customer_name || '').toLowerCase().includes(q);
      const docMatch = (ord.customer_doc || '222222222222')
        .toLowerCase()
        .includes(q);
      if (!nameMatch && !docMatch) return false;
    }

    return true;
  });

  const totalBruto = filteredOrders.reduce(
    (sum, o) => sum + Number(o.total || 0),
    0
  );
  const totalBaseSinInc = Math.round(totalBruto / 1.08);
  const totalInc8 = totalBruto - totalBaseSinInc;

  const rankingArticulos = Object.values(
    filteredOrders.reduce<
      Record<string, { name: string; qty: number; total: number }>
    >((acc, ord) => {
      (ord.items || []).forEach((it) => {
        if (!acc[it.name]) {
          acc[it.name] = { name: it.name, qty: 0, total: 0 };
        }
        acc[it.name].qty += it.quantity;
        acc[it.name].total += it.finalPrice * it.quantity;
      });
      return acc;
    }, {})
  ).sort((a, b) => b.qty - a.qty);

  const rankingVendedores = Object.values(
    filteredOrders.reduce<
      Record<string, { name: string; count: number; total: number }>
    >((acc, ord) => {
      const seller = ord.waiter_name || 'VENTA DIRECTA / WEB';
      if (!acc[seller]) {
        acc[seller] = { name: seller, count: 0, total: 0 };
      }
      acc[seller].count += 1;
      acc[seller].total += Number(ord.total || 0);
      return acc;
    }, {})
  ).sort((a, b) => b.total - a.total);
  return (
    <div className="space-y-6">
      {/* Panel de Filtros estilo ITS Contable */}
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-2xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">
                Informes Gerenciales y Facturación (JICR / POSC)
              </h2>
              <p className="text-xs text-gray-500">
                CASTILLO&apos;S PIZZA • JOSE IVAN CASTILLO RANGEL • NIT
                1099365552-1
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadOrdersReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-extrabold text-gray-800 hover:border-amber-400"
            >
              <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
              <span>Refrescar</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-extrabold text-[#FACC15] hover:bg-gray-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir Informe</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1 flex items-center gap-1 text-[11px] font-extrabold uppercase text-gray-600">
              <Filter className="h-3 w-3 text-amber-600" />
              <span>Tipo de Informe</span>
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-extrabold text-gray-900"
            >
              <option value="VENTAS_DIARIAS">Informe de Ventas Diarias</option>
              <option value="VENTAS_FACTURAS">
                Informe de Ventas por Facturas (JICR / POSC)
              </option>
              <option value="VENTAS_MENSAJEROS">
                Informe de Ventas Diarias por Mensajeros (Domicilios)
              </option>
              <option value="CIERRE_CAJA">
                Informe de Arqueo y Cierre de Caja (INC 8%)
              </option>
              <option value="RANKING_ARTICULOS">
                Ranking Artículos Más Vendidos
              </option>
              <option value="RANKING_VENDEDORES">
                Ranking de Ventas por Vendedor / Mesero
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Resoluciones
            </label>
            <select
              value={resolutionFilter}
              onChange={(e) => setResolutionFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-gray-900"
            >
              <option value="TODAS">Todas (JICR + POSC)</option>
              <option value="JICR">JICR - FACTURA DE VENTA</option>
              <option value="POSC">POSC - FACTURA DE VENTA</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Desde / Hasta
            </label>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-1/2 rounded-xl border border-gray-200 px-2 py-2 text-[11px] font-bold text-gray-900"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-1/2 rounded-xl border border-gray-200 px-2 py-2 text-[11px] font-bold text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Tercero (Nombre o NIT)
            </label>
            <input
              type="text"
              value={terceroQuery}
              onChange={(e) => setTerceroQuery(e.target.value)}
              placeholder="Buscar cliente o NIT..."
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs text-gray-900"
            />
          </div>
        </div>

        {/* Tarjetas Resumen Tributario (Subtotal + INC 8% = Total) */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3.5">
            <span className="block text-[11px] font-bold text-gray-500">
              Documentos / Facturas
            </span>
            <span className="text-xl font-extrabold text-gray-900">
              {filteredOrders.length}
            </span>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3.5">
            <span className="block text-[11px] font-bold text-gray-500">
              Subtotal Base
            </span>
            <span className="text-xl font-extrabold text-gray-900">
              {formatCOP(totalBaseSinInc)}
            </span>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
            <span className="block text-[11px] font-bold text-amber-800">
              Impoconsumo INC (8%)
            </span>
            <span className="text-xl font-extrabold text-amber-900">
              {formatCOP(totalInc8)}
            </span>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <span className="block text-[11px] font-bold text-emerald-800">
              Total Facturado
            </span>
            <span className="text-xl font-extrabold text-emerald-800">
              {formatCOP(totalBruto)}
            </span>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-2xs">
        {loading ? (
          <p className="py-8 text-center text-xs font-bold text-gray-400">
            Generando informe contable...
          </p>
        ) : reportType === 'RANKING_ARTICULOS' ? (
          <div className="overflow-x-auto">
            <h3 className="mb-3 text-sm font-extrabold text-gray-900">
              Ranking de Artículos Más Vendidos
            </h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-extrabold uppercase text-gray-500">
                  <th className="py-2.5 pr-3">Pos.</th>
                  <th className="py-2.5 pr-3">Artículo / Plato</th>
                  <th className="py-2.5 pr-3 text-right">Cantidad</th>
                  <th className="py-2.5 text-right">Total Vendido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rankingArticulos.map((art, i) => (
                  <tr key={art.name}>
                    <td className="py-2.5 pr-3 font-extrabold text-amber-700">
                      #{i + 1}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-gray-900">
                      {art.name}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-extrabold">
                      {art.qty}
                    </td>
                    <td className="py-2.5 text-right font-extrabold text-emerald-700">
                      {formatCOP(art.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : reportType === 'RANKING_VENDEDORES' ? (
          <div className="overflow-x-auto">
            <h3 className="mb-3 text-sm font-extrabold text-gray-900">
              Ranking de Ventas por Vendedor / Mesero
            </h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-extrabold uppercase text-gray-500">
                  <th className="py-2.5 pr-3">Vendedor / Mesero</th>
                  <th className="py-2.5 pr-3 text-right">Pedidos</th>
                  <th className="py-2.5 text-right">Total Facturado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rankingVendedores.map((ven) => (
                  <tr key={ven.name}>
                    <td className="py-2.5 pr-3 font-bold text-gray-900">
                      {ven.name}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-extrabold">
                      {ven.count}
                    </td>
                    <td className="py-2.5 text-right font-extrabold text-emerald-700">
                      {formatCOP(ven.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-extrabold uppercase text-gray-500">
                  <th className="py-2.5 pr-3">Resolución / No.</th>
                  <th className="py-2.5 pr-3">Fecha</th>
                  <th className="py-2.5 pr-3">Tercero / Cliente</th>
                  <th className="py-2.5 pr-3">Ubicación</th>
                  <th className="py-2.5 pr-3 text-right">Subtotal</th>
                  <th className="py-2.5 pr-3 text-right">INC 8%</th>
                  <th className="py-2.5 pr-3 text-right">Total</th>
                  <th className="py-2.5 text-right">Factura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((ord) => {
                  const tot = Number(ord.total || 0);
                  const base = Math.round(tot / 1.08);
                  const inc = tot - base;
                  const ser = (ord.invoice_series || 'POSC').toUpperCase();
                  return (
                    <tr key={ord.id} className="hover:bg-gray-50/80">
                      <td className="py-2.5 pr-3 font-extrabold text-gray-900">
                        {ser}-{ord.invoice_number || ord.id}
                      </td>
                      <td className="py-2.5 pr-3 text-gray-500">
                        {ord.created_at ? ord.created_at.slice(0, 10) : ''}
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-gray-800">
                        {ord.customer_name || 'CONSUMIDOR FINAL'}
                      </td>
                      <td className="py-2.5 pr-3 text-gray-600">
                        {ord.table_or_address}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-gray-700">
                        {formatCOP(base)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-amber-800">
                        {formatCOP(inc)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-extrabold text-emerald-700">
                        {formatCOP(tot)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setPreviewInvoice(ord)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gray-900 px-2.5 py-1 text-[11px] font-extrabold text-[#FACC15] hover:bg-gray-800"
                        >
                          <FileText className="h-3 w-3" />
                          <span>Ver PDF</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {previewInvoice && (
        <div
          onClick={() => setPreviewInvoice(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-gray-300 bg-white p-6 text-gray-900 shadow-2xl"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-gray-800 pb-4">
              <div>
                <h3 className="text-lg font-extrabold uppercase tracking-tight">
                  CASTILLO&apos;S PIZZA
                </h3>
                <p className="text-xs font-extrabold text-gray-800">
                  JOSE IVAN CASTILLO RANGEL
                </p>
                <p className="text-[11px] font-bold text-gray-600">
                  NIT: 1099365552-1 • No Responsable de IVA
                </p>
                <p className="text-[11px] text-gray-600">
                  CR 8 6 88 P 3 BRR CENTRO - LEBRIJA, SANTANDER
                </p>
                <p className="text-[11px] text-gray-600">Tel: 3012882001</p>
              </div>

              <div className="rounded-xl border-2 border-gray-800 px-4 py-2 text-center">
                <span className="block text-[10px] font-extrabold uppercase text-gray-600">
                  FACTURA DE VENTA
                </span>
                <span className="text-base font-extrabold text-gray-900">
                  No. {(previewInvoice.invoice_series || 'POSC').toUpperCase()}-
                  {previewInvoice.invoice_number || previewInvoice.id}
                </span>
                <span className="mt-0.5 block text-[10px] text-gray-500">
                  Fecha:{' '}
                  {previewInvoice.created_at
                    ? previewInvoice.created_at.slice(0, 10)
                    : ''}
                </span>
              </div>
            </div>

            <div className="my-3 grid grid-cols-1 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs sm:grid-cols-2">
              <div>
                <span className="font-bold text-gray-500">CLIENTE: </span>
                <span className="font-extrabold">
                  {previewInvoice.customer_name || 'CONSUMIDOR FINAL'}
                </span>
              </div>
              <div>
                <span className="font-bold text-gray-500">NIT / C.C.: </span>
                <span className="font-extrabold">
                  {previewInvoice.customer_doc || '222222222222'}
                </span>
              </div>
              <div>
                <span className="font-bold text-gray-500">DIRECCIÓN: </span>
                <span>{previewInvoice.table_or_address}</span>
              </div>
              <div>
                <span className="font-bold text-gray-500">FORMA DE PAGO: </span>
                <span className="font-extrabold">
                  CONTADO • {previewInvoice.payment_method || 'EFECTIVO'}
                </span>
              </div>
            </div>

            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y-2 border-gray-800 bg-gray-100 text-[11px] font-extrabold uppercase">
                  <th className="py-2 text-left">CANT.</th>
                  <th className="py-2 text-left">DESCRIPCIÓN</th>
                  <th className="py-2 text-right">VR. UNI</th>
                  <th className="py-2 text-right">% INC</th>
                  <th className="py-2 text-right">TOTAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(previewInvoice.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2 font-bold">{it.quantity}</td>
                    <td className="py-2 font-bold">{it.name}</td>
                    <td className="py-2 text-right">
                      {formatCOP(it.finalPrice)}
                    </td>
                    <td className="py-2 text-right">8%</td>
                    <td className="py-2 text-right font-extrabold">
                      {formatCOP(it.finalPrice * it.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(() => {
              const tot = Number(previewInvoice.total || 0);
              const sub = Math.round(tot / 1.08);
              const inc = tot - sub;
              return (
                <div className="mt-4 grid grid-cols-1 gap-4 border-t-2 border-gray-800 pt-3 sm:grid-cols-12">
                  <div className="sm:col-span-7 space-y-2 text-[11px]">
                    <div className="rounded-lg border border-gray-300 bg-gray-50 p-2 font-bold">
                      Valor en letras: {numberToWordsCOP(tot)}
                    </div>
                    <p className="font-extrabold uppercase text-gray-700">
                      RESPONSABLE DE IMPOCONSUMO
                    </p>
                    <div className="grid grid-cols-2 gap-4 pt-6 text-center text-[10px] font-bold text-gray-600">
                      <div className="border-t border-gray-500 pt-1">
                        AUTORIZA (CASTILLO&apos;S PIZZA)
                      </div>
                      <div className="border-t border-gray-500 pt-1">
                        ACEPTADA (CLIENTE / NIT C.C.)
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-5 rounded-xl border border-gray-300 bg-gray-50 p-3 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="font-bold text-gray-600">SUBTOTAL:</span>
                      <span className="font-bold">{formatCOP(sub)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-bold text-gray-600">IVA:</span>
                      <span>$0</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-bold text-gray-600">INC (8%):</span>
                      <span className="font-bold">{formatCOP(inc)}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-400 pt-1.5 text-sm font-extrabold text-gray-900">
                      <span>TOTAL:</span>
                      <span>{formatCOP(tot)}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2.5 text-xs font-extrabold text-[#FACC15] hover:bg-gray-800"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimir Factura</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="rounded-xl border border-gray-300 px-4 py-2.5 text-xs font-extrabold text-gray-700 hover:bg-gray-50"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
