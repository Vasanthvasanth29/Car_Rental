// Component that renders printable billing payment receipts for advances and partial payments with company branding.
import React, { useEffect, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import api from "../api";
import logo from "../assets/logo.png";
import html2pdf from 'html2pdf.js';

const AdvanceReceipt = () => {
  const { id } = useParams();
  const { search } = useLocation();
  const queryParams = new URLSearchParams(search);
  const txIndex = queryParams.get("index");

  const [data, setData] = useState(null);
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (data) {
      setRemarks(data.advance_remarks || "Payment received for booking.");
    }
  }, [data]);
  useEffect(() => {
    api.get(`/bookings/${id}`)
      .then(res => {
        setData(res.data);
      })
      .catch(err => console.error("Fetch Error:", err));
  }, [id]);
  useEffect(() => {
    if (data) {
      // Auto-download disabled
    }
  }, [data]);
  if (!data) return <div style={{padding: '50px', textAlign: 'center'}}>Loading Receipt...</div>;

  const total = parseFloat(data.total_price || 0);

  // Parse payment history
  let dbPaymentHistory = [];
  try {
    if (data.payment_history) {
      dbPaymentHistory = JSON.parse(data.payment_history);
    }
  } catch (e) {
    console.error(e);
  }

  const advancePaid = parseFloat(data.advance_paid) || 0;
  let paymentHistory = [...dbPaymentHistory];

  const hasAdvanceInDb = dbPaymentHistory.some(item => item.type === 'Advance');
  if (advancePaid > 0 && !hasAdvanceInDb) {
      paymentHistory.unshift({
          date: data.booking_date || data.created_at || new Date().toISOString(),
          type: 'Advance',
          description: 'Advance Payment',
          amount: advancePaid,
          mode: data.payment_method || 'Cash'
      });
  }

  if (data && parseFloat(data.deposit) > 0) {
      paymentHistory.unshift({
          date: data.booking_date || data.created_at || new Date().toISOString(),
          type: 'Deposit',
          description: 'Security Deposit (Refundable)',
          amount: parseFloat(data.deposit),
          mode: data.payment_method || 'Cash'
      });
  }

  // Find targeted transaction
  let parsedIndex = parseInt(txIndex, 10);

  // If no index provided, default to the latest payment transaction
  if (isNaN(parsedIndex) && paymentHistory.length > 0) {
      parsedIndex = paymentHistory.length - 1;
  }

  const isSpecificTx = !isNaN(parsedIndex) && parsedIndex >= 0 && parsedIndex < paymentHistory.length;

  const currentTx = isSpecificTx ? paymentHistory[parsedIndex] : null;
  const receiptTitle = currentTx ? `${currentTx.type.toUpperCase()} RECEIPT` : "RECEIPT";
  const amountReceived = currentTx ? parseFloat(currentTx.amount || 0) : advancePaid;

  const handleDownloadPDF = () => {
    const element = document.getElementById('advance-receipt-capture');
    if (!element) return;
    const invoiceNo = data?.booking_id || data?.id || 'Unknown';
    const prefix = receiptTitle.replace(/\s+/g, '');
    const opt = {
      margin:       0,
      filename:     `${prefix}_INV-${invoiceNo}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, windowWidth: 800, ignoreElements: (el) => el.classList && el.classList.contains('no-print') },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
  };

  // Calculate Balance Due up to the selected transaction
  let balance = (total - advancePaid).toFixed(2);
  let displayAmountReceived = amountReceived;
  if (isSpecificTx) {
    if (currentTx.type === 'Final') {
      balance = (0).toFixed(2);
    } else {
      const totalPaidUpToCurrent = paymentHistory.slice(0, parsedIndex + 1).reduce((sum, tx) => {
          if (tx.type === 'Deposit') return sum;
          return sum + parseFloat(tx.amount || 0);
      }, 0);
      balance = Math.max(0, total - totalPaidUpToCurrent).toFixed(2);
    }
  } else {
      if (data.payment_status === 'Paid') {
          balance = (0).toFixed(2);
          displayAmountReceived = paymentHistory.reduce((sum, tx) => {
              if (tx.type === 'Deposit') return sum;
              return sum + parseFloat(tx.amount || 0);
          }, 0);
      }
  }

  return (
    <div className="receipt-container" id="advance-receipt-capture">

      <div className="receipt-header-main">
        <div className="header-column side-text left-align">
          <h2 className="brand-eng">AL NAMMUR RENT A CAR LLC</h2>
          <p className="contact-info">Tel: +971 4 458 0610</p>
          <p className="contact-info">Mob: +971 52 142 4234</p>
          <p className="contact-info">Mob: +971 58 197 6064</p>
          <p className="contact-info">Mob: +971 55 695 9765</p>
        </div>

        <div className="header-column center-logo-box">
          <img src={logo} alt="Al Nammur Logo" className="logo-large" />
        </div>

        <div className="header-column side-text right-align">
          <h2 className="brand-ara">النمر لتأجير السيارات ذ.م.م</h2>
          <p className="contact-info-ar">هاتف: ٠٤٤٥٨٠٦١٠ ٩٧١+</p>
          <p className="contact-info-ar">جوال: ٠٥٢١٤٢٤٢٣٤ ٩٧١+</p>
          <p className="contact-info-ar">جوال: ٠٥٨١٩٧٦٠٦٤ ٩٧١+</p>
          <p className="contact-info-ar">جوال: ٠٥٥٦٩٥٩٧٦٥ ٩٧١+</p>
        </div>
      </div>

      <div className="title-section">
        <span className="title-text">{receiptTitle}</span>
      </div>

      <div className="details-grid">
        <div className="detail-row">
          <label>Receipt No:</label>
          <div className="value-line">REC-{data.booking_id || data.id}</div>
          <label className="label-spacing">Date:</label>
          <div className="value-line" style={{width: '130px'}}>
            {currentTx ? new Date(currentTx.date).toLocaleDateString('en-GB') : (data.booking_date ? new Date(data.booking_date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB'))}
          </div>
        </div>

        <div className="detail-row">
          <label>Customer Name:</label>
          <div className="value-line uppercase">{data.full_name || data.customer_name || "N/A"}</div>
        </div>

        <div className="detail-row">
          <label>Vehicle Details:</label>
          <div className="value-line">
            {data.car_brand || data.brand} {data.car_model || data.model} ({data.car_year || data.year})
          </div>
          <label className="label-spacing">Agreement No:</label>
          <div className="value-line" style={{width: '130px'}}>#{data.booking_id || data.id}</div>
        </div>

        <div className="detail-row">
          <label>Payment Mode:</label>
          <div className="value-line">{currentTx ? (currentTx.mode || 'Cash') : (data.payment_method || data.payment_type || 'Cash')}</div>
          <label className="label-spacing">Type:</label>
          <div className="value-line">{currentTx ? currentTx.type : 'Advance'}</div>
        </div>
      </div>

        <div className="description-area">
          <p><strong>Description:</strong> {currentTx && currentTx.type === 'Final' ? 'Final settlement payment for vehicle rental.' : (currentTx && currentTx.type === 'Advance' ? 'Advance payment for vehicle rental.' : (currentTx && currentTx.type === 'Partial' ? 'Partial payment for vehicle rental.' : 'Payment for vehicle rental.'))}</p>
        </div>

        <div className="amount-highlight-box">
           <div className="detail-row">
            <label>{currentTx && currentTx.type === 'Final' ? 'Settlement Amount:' : (currentTx && currentTx.type === 'Advance' ? 'Advance Received:' : (currentTx && currentTx.type === 'Partial' ? 'Partially Paid:' : 'Amount Received:'))}</label>
            <div className="value-line"><strong>AED {displayAmountReceived.toFixed(2)}</strong></div>
          </div>
          {currentTx && currentTx.type === 'Partial' && (
             <div className="detail-row" style={{marginTop: '10px'}}>
               <label>Balance Due:</label>
               <div className="value-line"><strong>AED {balance}</strong></div>
             </div>
          )}
          <div className="detail-row" style={{marginTop: '10px'}}>
            <label>Amount in Words:</label>
            <div className="value-line italic">{displayAmountReceived} UAE Dirhams Only</div>
          </div>
        </div>{(balance === '0.00' && (!currentTx || currentTx.type !== 'Partial')) ? (
          <div style={{
            border: '2px solid #22c55e',
            color: '#22c55e',
            padding: '10px 20px',
            borderRadius: '6px',
            fontWeight: 'bold',
            fontSize: '13px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '20px'
          }}>
            ✓ Payment Completed Successfully
          </div>
        ) : null}
      <div className="signature-area">
        <div className="signature-box"><div className="border-top-black"></div><p>Authorized Signatory</p></div>
        <div className="signature-box"><div className="border-top-black"></div><p>Customer Signature</p></div>
      </div>

      <div className="no-print" style={{ textAlign: 'center', marginTop: '20px' }}>
        <button onClick={handleDownloadPDF} style={{ padding: '10px 20px', background: '#333', color: 'white', border: 'none', cursor: 'pointer' }}>
          Download Receipt
        </button>
      </div>

      <style>{`
        .receipt-container { width: 100%; max-width: 790px; margin: 0 auto; padding: 20px; background: #fff; color: #000; font-family: 'Arial', sans-serif; box-sizing: border-box; }

        /* HEADER LAYOUT */
        .receipt-header-main {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          margin-bottom: 20px;
        }
        .header-column { flex: 1; display: flex; flex-direction: column; justify-content: center; }
        .side-text { width: 33%; }
        .center-logo-box {
          width: 34%;
          align-items: center;
        }

        .logo-large {
          width: 100%;
          max-width: 250px;
          height: auto;
          object-fit: contain;
        }

        .left-align { text-align: left; }
        .right-align { text-align: right; }

        .brand-eng { margin: 0 0 5px 0; font-size: 15px; color: #b08d57; font-weight: 900; line-height: 1.2; text-transform: uppercase; }
        .brand-ara { margin: 0 0 5px 0; font-size: 20px; font-weight: bold; line-height: 1.2; color: #000; }
        .contact-info, .contact-info-ar { margin: 2px 0; font-size: 12px; font-weight: 600; color: #333; }

        .title-section { border-top: 2px solid #000; border-bottom: 2px solid #000; text-align: center; padding: 10px 0; margin: 25px 0; background: #fdfdfd; }
        .title-text { font-weight: 900; font-size: 20px; letter-spacing: 1.5px; text-transform: uppercase; }

        .details-grid { margin-top: 30px; }
        .detail-row { display: flex; align-items: flex-end; margin-bottom: 25px; width: 100%; }
        .detail-row label { font-size: 14px; font-weight: bold; margin-right: 10px; white-space: nowrap; }
        .value-line { border-bottom: 1px solid #000; flex-grow: 1; padding: 0 5px; font-size: 15px; min-height: 22px; }
        .label-spacing { margin-left: 25px; }
        .uppercase { text-transform: uppercase; }
        .italic { font-style: italic; color: #444; }

        .description-area { background: #f9f9f9; padding: 15px; border: 1px dashed #ccc; margin: 20px 0; font-size: 13px; line-height: 1.5; }

        .payment-area { display: flex; justify-content: flex-end; margin-top: 40px; }
        .payment-box { width: 320px; border: 2px solid #464646; padding: 15px; }
        .pay-line { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
        .total-highlight { border-top: 1px solid #000; margin-top: 5px; padding-top: 10px; font-size: 18px; font-weight: bold; }
        .fw-700 { font-weight: 700; }

        .signature-area { display: flex; justify-content: space-between; margin-top: 90px; }
        .signature-box { width: 220px; text-align: center; }
        .border-top-black { border-top: 1px solid #000; margin-bottom: 5px; }
        .signature-box p { font-size: 14px; font-weight: bold; }

        .action-btn { padding: 12px 50px; background: #000; color: #fff; border: none; cursor: pointer; border-radius: 4px; font-weight: bold; font-size: 16px; }

        @media print {
          .no-print { display: none !important; }
          .receipt-container { padding: 0 !important; margin: 0 !important; width: 210mm !important; max-width: 210mm !important; border: none; box-shadow: none; }
        }
      `}</style>
    </div>
  );
};

export default AdvanceReceipt;