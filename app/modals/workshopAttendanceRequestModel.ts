import mongoose, { Schema, Document } from "mongoose";

export interface IWorkshopAttendanceRequest extends Document {
  workshopId: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  email: string;
  howDidYouKnow: "TGN" | "Instructor page" | "Ads" | "Friends and Family";
  areaOfResidence?: string;
  age?: number;
  type: "available" | "waitlist" ;
  instapayImage: string;
  paymentMethod?: "instapay" | "kashier" | "free";
  paymentStatus?: "pending" | "awaiting_payment" | "paid" | "failed" | "expired" | "free";
  paymentReference?: string;
  kashierSessionId?: string;
  kashierTransactionId?: string;
  amountPaid?: number;
  paidAt?: Date;
  failureReason?: string;
  status?: "pending" | "approved" | "rejected" |"archived";
  notes?: string;
  seen: boolean;
  checkInToken?: string;
  checkedIn?: boolean;
  checkedInAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WorkshopAttendanceRequestSchema = new Schema<IWorkshopAttendanceRequest>(
  {
    workshopId: {
      type: Schema.Types.ObjectId,
      ref: "workshops",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    howDidYouKnow: {
      type: String,
      enum: ["TGN", "Instructor page", "Ads", "Friends and Family"],
      required: true,
    },
    areaOfResidence: {
      type: String,
      trim: true,
    },
    age: {
      type: Number,
      min: 1,
      max: 120,
    },
    type: {
      type: String,
      enum: ["available", "waitlist"],
      required: true,
    },
    instapayImage: { type: String, required: false },
    paymentMethod: {
      type: String,
      enum: ["instapay", "kashier", "free"],
      default: "instapay",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "awaiting_payment", "paid", "failed", "expired", "free"],
      default: "pending",
    },
    paymentReference: { type: String, index: true, sparse: true },
    kashierSessionId: { type: String, index: true, sparse: true },
    kashierTransactionId: { type: String },
    amountPaid: { type: Number, min: 0 },
    paidAt: { type: Date },
    failureReason: { type: String },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected","archived"],
      default: "pending",
      required:false
    },
    notes: { type: String, trim: true },
    seen: { type: Boolean, default: false },
    checkInToken: { type: String, index: true, sparse: true },
    checkedIn: { type: Boolean, default: false },
    checkedInAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

const WorkshopAttendanceRequestModel =
  mongoose.models.workshopAttendanceRequests ||
  mongoose.model<IWorkshopAttendanceRequest>(
    "workshopAttendanceRequests",
    WorkshopAttendanceRequestSchema
  );

export default WorkshopAttendanceRequestModel;
