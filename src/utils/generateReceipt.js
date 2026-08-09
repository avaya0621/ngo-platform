import jsPDF from 'jspdf'
import { format } from 'date-fns'

/**
 * Generates an 80G-style donation receipt as a PDF and triggers a download.
 *
 * IMPORTANT — before real donors use this:
 * The fields below (NGO_NAME, REGISTRATION details, 80G number) are
 * placeholders. Real 80G receipts have specific legal requirements set by
 * the Income Tax Department — get the exact required fields and wording
 * from whoever handles the NGO's 80G/12A compliance before this goes live.
 * This function gives you the generation mechanism; the template content
 * needs a compliance review.
 */

const NGO_NAME = 'NGO Name' // TODO: replace with real registered NGO name
const NGO_ADDRESS = '[NGO registered address]' // TODO
const NGO_PAN = '[NGO PAN number]' // TODO
const NGO_80G_REG_NO = '[80G registration number]' // TODO
const NGO_12A_REG_NO = '[12A registration number]' // TODO

/**
 * @param {Object} donation
 * @param {string} donation.receiptNumber - e.g. "NGO/80G/2026/0001"
 * @param {string} donation.donorName
 * @param {string} donation.donorEmail
 * @param {string} [donation.donorPan]
 * @param {number} donation.amount
 * @param {string} donation.paymentId - Razorpay payment id
 * @param {Date|string} donation.date
 * @returns {jsPDF} the generated PDF document (caller decides save/upload)
 */
export function generateDonationReceipt(donation) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 20
  let y = 25

  // Header
  doc.setFontSize(18)
  doc.setFont(undefined, 'bold')
  doc.text(NGO_NAME, margin, y)
  y += 7

  doc.setFontSize(9)
  doc.setFont(undefined, 'normal')
  doc.text(NGO_ADDRESS, margin, y)
  y += 5
  doc.text(`PAN: ${NGO_PAN}  |  80G Reg. No: ${NGO_80G_REG_NO}  |  12A Reg. No: ${NGO_12A_REG_NO}`, margin, y)
  y += 12

  doc.setDrawColor(200)
  doc.line(margin, y, pageWidth - margin, y)
  y += 10

  // Title
  doc.setFontSize(14)
  doc.setFont(undefined, 'bold')
  doc.text('DONATION RECEIPT', pageWidth / 2, y, { align: 'center' })
  y += 5
  doc.setFontSize(9)
  doc.setFont(undefined, 'normal')
  doc.text('(Eligible for tax exemption under Section 80G of the Income Tax Act, 1961)', pageWidth / 2, y, {
    align: 'center',
  })
  y += 15

  // Receipt meta
  doc.setFontSize(10)
  doc.text(`Receipt No: ${donation.receiptNumber}`, margin, y)
  doc.text(`Date: ${format(new Date(donation.date), 'dd MMM yyyy')}`, pageWidth - margin, y, { align: 'right' })
  y += 15

  // Donor details box
  doc.setFont(undefined, 'bold')
  doc.text('Donor Details', margin, y)
  y += 7
  doc.setFont(undefined, 'normal')
  doc.text(`Name: ${donation.donorName}`, margin, y)
  y += 6
  doc.text(`Email: ${donation.donorEmail}`, margin, y)
  y += 6
  if (donation.donorPan) {
    doc.text(`PAN: ${donation.donorPan}`, margin, y)
    y += 6
  }
  y += 8

  // Amount box
  doc.setDrawColor(230)
  doc.setFillColor(250, 247, 237)
  doc.roundedRect(margin, y, pageWidth - margin * 2, 20, 2, 2, 'FD')
  doc.setFont(undefined, 'bold')
  doc.setFontSize(12)
  doc.text('Amount Donated:', margin + 5, y + 13)
  doc.text(`Rs. ${Number(donation.amount).toLocaleString('en-IN')}`, pageWidth - margin - 5, y + 13, {
    align: 'right',
  })
  y += 32

  doc.setFontSize(9)
  doc.setFont(undefined, 'normal')
  doc.text(`Payment Reference: ${donation.paymentId}`, margin, y)
  y += 15

  // Footer note
  doc.setFontSize(8)
  doc.setTextColor(120)
  doc.text(
    'This receipt is issued electronically and does not require a physical signature.',
    margin,
    y
  )
  y += 5
  doc.text(
    'Please retain this receipt for your tax records. For queries, contact us at the email above.',
    margin,
    y
  )

  return doc
}

/**
 * Generates a simple sequential-looking receipt number.
 * NOTE: true sequential numbering (required for clean 80G audit trails)
 * needs a database sequence/counter so numbers never collide or skip
 * under concurrent donations. This timestamp+random version is fine for
 * development; swap in a Postgres sequence before relying on it for
 * real compliance records.
 */
export function generateReceiptNumber() {
  const year = new Date().getFullYear()
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `NGO/80G/${year}/${rand}`
}
