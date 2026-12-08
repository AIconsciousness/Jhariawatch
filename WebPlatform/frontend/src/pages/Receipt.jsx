import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { subscriptionAPI } from '../services/api';
import { BUSINESS, businessAddress, formatINR, supportMailto } from '../config/business';
import PublicHeader from '../components/PublicHeader';
import SiteFooter from '../components/SiteFooter';
import {
  ArrowLeft, BadgeCheck, Building2, CreditCard, Download, Mail, Printer, Receipt as ReceiptIcon, ShieldCheck
} from 'lucide-react';

const formatDate = (value, hi = false) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatDateTime = (value, hi = false) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(hi ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
};

const Row = ({ label, value, strong = false, mono = false }) => (
  <div className="flex items-start justify-between gap-4 py-1.5">
    <span className="text-[13px] text-gray-500 dark:text-gray-400">{label}</span>
    <span
      className={`text-[13px] text-right break-all ${strong ? 'font-bold text-gray-900 dark:text-white' : 'font-semibold text-gray-800 dark:text-gray-200'} ${mono ? 'font-mono text-[12px]' : ''}`}
    >
      {value}
    </span>
  </div>
);

/**
 * Printable invoice / payment receipt.
 *
 * Route: /receipt/:invoiceNo (invoice number like JW/2026-27/0001, or a
 * Razorpay payment id). Reads GET /api/subscription/invoices/:invoiceNo, so the
 * page always shows the same numbers that the backend emailed.
 */
const Receipt = () => {
  const { invoiceNo } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('t') || '';
  const { language } = useLanguage();
  const hi = language === 'hi';

  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const pick = (value) => (value && typeof value === 'object' ? value[language] || value.en : value);

  useEffect(() => {
    const previous = document.title;
    document.title = hi ? 'भुगतान रसीद — JhariaWatch' : 'Payment receipt — JhariaWatch';
    return () => { document.title = previous; };
  }, [hi]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Signed links (email / Android app) carry ?t=… and need no session;
      // otherwise the receipt is read from the signed-in user's own ledger.
      const response = token
        ? await subscriptionAPI.getPublicInvoice(invoiceNo, token)
        : await subscriptionAPI.getInvoice(invoiceNo);
      const data = response.data?.data?.invoice;
      if (!data) throw new Error('missing invoice');
      setInvoice(data);
    } catch (requestError) {
      const code = requestError.response?.data?.error?.code;
      const status = requestError.response?.status;
      if (code === 'INVOICE_NOT_FOUND' || status === 404) setError('not_found');
      else if (code === 'INVALID_RECEIPT_LINK') setError('bad_link');
      else if (code === 'AUTH_REQUIRED' || code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN') setError('sign_in');
      else setError('failed');
    } finally {
      setLoading(false);
    }
  }, [invoiceNo, token]);

  useEffect(() => { load(); }, [load]);

  const seller = invoice?.seller || {
    brand: BUSINESS.brand,
    legalName: BUSINESS.legalName,
    address: businessAddress(),
    gstin: BUSINESS.gstin,
    supportEmail: BUSINESS.supportEmail,
    supportPhone: BUSINESS.phone
  };
  const planName = pick(invoice?.planName) || 'Pro';
  const periodLabel = invoice?.period === 'yearly'
    ? (hi ? 'वार्षिक (1 वर्ष)' : 'Yearly (1 year)')
    : (hi ? 'मासिक (1 महीना)' : 'Monthly (1 month)');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <div className="jw-no-print"><PublicHeader /></div>

      <main className="flex-1 jw-print-page">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="jw-no-print flex flex-wrap items-center justify-between gap-3 mb-6">
            <Link
              to="/pro"
              className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-sky-700 dark:hover:text-sky-400"
            >
              <ArrowLeft className="w-4 h-4" />
              {hi ? 'प्लान और बिलिंग पर वापस' : 'Back to plans & billing'}
            </Link>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => window.print()}
                disabled={!invoice}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                {hi ? 'प्रिंट / PDF' : 'Print / Save PDF'}
              </button>
              <a
                href={supportMailto(`Invoice ${invoice?.invoiceNo || invoiceNo}`)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                <Mail className="w-4 h-4" />
                {hi ? 'सहायता' : 'Need help?'}
              </a>
            </div>
          </div>

          {loading && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 animate-pulse">
              <div className="h-4 w-40 bg-gray-200 dark:bg-gray-700 rounded mb-3" />
              <div className="h-8 w-64 bg-gray-200 dark:bg-gray-700 rounded mb-6" />
              <div className="space-y-3">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="h-3 bg-gray-100 dark:bg-gray-700/60 rounded" />
                ))}
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-amber-200 dark:border-amber-900 p-8 text-center">
              <ReceiptIcon className="w-10 h-10 mx-auto text-amber-500" />
              <h1 className="mt-3 text-xl font-bold text-gray-900 dark:text-white">
                {error === 'not_found'
                  ? (hi ? 'यह रसीद नहीं मिली' : 'We could not find that receipt')
                  : error === 'bad_link'
                    ? (hi ? 'यह रसीद लिंक मान्य नहीं है' : 'This receipt link is not valid')
                    : error === 'sign_in'
                      ? (hi ? 'रसीद देखने के लिए साइन इन करें' : 'Sign in to see this receipt')
                      : (hi ? 'रसीद लोड नहीं हो सकी' : 'Could not load the receipt')}
              </h1>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 max-w-lg mx-auto">
                {error === 'not_found'
                  ? (hi
                    ? 'रसीद उसी खाते से खुलती है जिससे भुगतान हुआ था। उसी खाते से साइन इन करें या हमें लिखें — हम रसीद दोबारा ईमेल कर देंगे।'
                    : 'Receipts open only from the account that made the payment. Sign in with that account, or write to us and we will email the receipt again.')
                  : error === 'bad_link'
                    ? (hi
                      ? 'लिंक अधूरा कॉपी हुआ लगता है। ईमेल में दिए बटन से दोबारा खोलें, या साइन इन करके “मेरा प्लान → इनवॉइस और रसीदें” से खोलें।'
                      : 'The link looks incomplete. Open it again from the button in your email, or sign in and use “My plan → Invoices & receipts”.')
                    : error === 'sign_in'
                      ? (hi
                        ? 'आप साइन इन नहीं हैं। अपने खाते से लॉगिन करें और “मेरा प्लान → इनवॉइस और रसीदें” से रसीद खोलें।'
                        : 'You are not signed in. Log in with your account and open it from “My plan → Invoices & receipts”.')
                      : (hi
                        ? 'नेटवर्क में दिक्कत है। एक मिनट बाद फिर कोशिश करें।'
                        : 'There was a network problem. Please try again in a minute.')}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {error === 'sign_in' ? (
                  <Link
                    to={`/login?redirect=${encodeURIComponent(`/receipt/${invoiceNo}`)}`}
                    className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition"
                  >
                    {hi ? 'साइन इन करें' : 'Sign in'}
                  </Link>
                ) : (
                  <button
                    onClick={load}
                    className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition"
                  >
                    {hi ? 'फिर कोशिश करें' : 'Try again'}
                  </button>
                )}
                <Link
                  to="/pro"
                  className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                >
                  {hi ? 'मेरा प्लान' : 'My plan'}
                </Link>
              </div>
            </div>
          )}

          {!loading && !error && invoice && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm jw-print-card overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-600 px-6 py-6 text-white">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-100/90">
                      {hi ? 'भुगतान रसीद / इनवॉइस' : 'Payment receipt / invoice'}
                    </p>
                    <h1 className="mt-1 text-2xl font-extrabold">{seller.brand || BUSINESS.brand}</h1>
                    <p className="text-[11px] text-emerald-100/80 mt-0.5">{periodLabel}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      {invoice.status === 'paid' ? (hi ? 'भुगतान हुआ' : 'Paid') : invoice.status}
                    </span>
                    <p className="mt-2 font-mono text-sm">{invoice.invoiceNo}</p>
                    <p className="text-[11px] text-emerald-100/80">{formatDate(invoice.paidAt, hi)}</p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-6 space-y-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-gray-500 font-bold mb-1">
                      {hi ? 'ग्राहक' : 'Billed to'}
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{invoice.customer?.name || '—'}</p>
                    <p className="text-[13px] text-gray-600 dark:text-gray-400 break-all">{invoice.customer?.email || '—'}</p>
                    {invoice.customer?.phone ? (
                      <p className="text-[13px] text-gray-600 dark:text-gray-400">{invoice.customer.phone}</p>
                    ) : null}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] uppercase tracking-wide text-gray-500 font-bold mb-1">
                      {hi ? 'जारीकर्ता' : 'Issued by'}
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5 sm:justify-end">
                      <Building2 className="w-3.5 h-3.5" /> {seller.legalName}
                    </p>
                    <p className="text-[13px] text-gray-600 dark:text-gray-400">{seller.address}</p>
                    <p className="text-[13px] text-gray-600 dark:text-gray-400 break-all">{seller.supportEmail}</p>
                    {seller.gstin ? (
                      <p className="text-[12px] text-gray-500 mt-1">GSTIN: {seller.gstin}</p>
                    ) : null}
                  </div>
                </div>


                <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wide text-gray-500 font-bold">
                          {hi ? 'विवरण' : 'Description'}
                        </th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wide text-gray-500 font-bold">
                          {hi ? 'राशि' : 'Amount'}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-gray-100 dark:border-gray-700">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {seller.brand || 'JhariaWatch'} {planName}
                          </p>
                          <p className="text-[12px] text-gray-500 dark:text-gray-400">
                            {periodLabel} &bull; {formatDate(invoice.periodStart, hi)} – {formatDate(invoice.periodEnd, hi)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                          {formatINR(invoice.amount)}
                        </td>
                      </tr>
                      <tr className="border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30">
                        <td className="px-4 py-2.5 text-[12px] text-gray-600 dark:text-gray-300">
                          {invoice.taxes?.note || 'Amount is inclusive of all applicable taxes.'}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[12px] text-gray-500 dark:text-gray-400">
                          {hi ? 'कर शामिल' : 'Tax included'}
                        </td>
                      </tr>
                      <tr className="border-t-2 border-gray-200 dark:border-gray-600">
                        <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                          {hi ? 'कुल भुगतान' : 'Total paid'}
                        </td>
                        <td className="px-4 py-3 text-right text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                          {formatINR(invoice.amount)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>


                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                    <p className="text-[10px] uppercase tracking-wide text-gray-500 font-bold mb-1 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> {hi ? 'भुगतान विवरण' : 'Payment details'}
                    </p>
                    <Row label={hi ? 'माध्यम' : 'Method'} value={String(invoice.method || 'Razorpay').toUpperCase()} />
                    <Row label={hi ? 'गेटवे' : 'Gateway'} value={`${invoice.provider} (${invoice.providerMode})`} />
                    <Row label={hi ? 'तिथि' : 'Paid on'} value={formatDateTime(invoice.paidAt, hi)} />
                    <Row label={hi ? 'ट्रांजैक्शन आईडी' : 'Transaction ID'} value={invoice.paymentId || '—'} mono />
                  </div>
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                    <p className="text-[10px] uppercase tracking-wide text-gray-500 font-bold mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" /> {hi ? 'सदस्यता' : 'Subscription'}
                    </p>
                    <Row label={hi ? 'प्लान' : 'Plan'} value={planName} strong />
                    <Row label={hi ? 'अवधि' : 'Billing'} value={periodLabel} />
                    <Row label={hi ? 'शुरू' : 'Start'} value={formatDate(invoice.periodStart, hi)} />
                    <Row label={hi ? 'वैध तक' : 'Valid till'} value={formatDate(invoice.periodEnd, hi)} strong />
                  </div>
                </div>


                <div className="rounded-xl bg-sky-50 dark:bg-gray-700/40 border border-sky-100 dark:border-gray-700 p-4 text-[12px] text-sky-900 dark:text-sky-100 leading-relaxed">
                  <p>
                    {hi
                      ? 'यह कंप्यूटर द्वारा जनरेट की गई रसीद है — इस पर अलग हस्ताक्षर की आवश्यकता नहीं है। भुगतान Razorpay के माध्यम से सुरक्षित रूप से लिया गया है।'
                      : 'This is a computer-generated receipt and does not require a physical signature. The payment was processed securely by Razorpay.'}
                  </p>
                  <p className="mt-1.5">
                    {hi ? 'रिफंड और रद्दीकरण:' : 'Refunds & cancellation:'}{' '}
                    <Link to="/refund-policy" className="underline font-semibold">
                      {hi ? 'नीति देखें' : 'read the policy'}
                    </Link>
                    {' '}&bull;{' '}
                    <a href={supportMailto(`Question about invoice ${invoice.invoiceNo}`)} className="underline font-semibold">
                      {seller.supportEmail}
                    </a>
                  </p>
                </div>

                <div className="jw-no-print flex flex-wrap gap-2">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold hover:opacity-90 transition"
                  >
                    <Download className="w-4 h-4" />
                    {hi ? 'PDF में सहेजें' : 'Save as PDF'}
                  </button>
                  <Link
                    to="/pro"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    {hi ? 'सभी रसीदें' : 'All receipts'}
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <div className="jw-no-print"><SiteFooter /></div>
    </div>
  );
};

export default Receipt;

