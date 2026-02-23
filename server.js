const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.static("public"));
mongoose.connect("mongodb://localhost:27017/churn_analysis")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

const Customer = mongoose.model("Customer", new mongoose.Schema({}, { strict: false }), "customers");


// API 1: Overall Churn
app.get("/api/overall-churn", async (req, res) => {
  const result = await Customer.aggregate([
    {
      $group: {
        _id: null,
        totalCustomers: { $sum: 1 },
        churnedCustomers: {
          $sum: {
            $cond: [{ $eq: ["$Churn", "Yes"] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        totalCustomers: 1,
        churnRate: {
          $multiply: [
            { $divide: ["$churnedCustomers", "$totalCustomers"] },
            100
          ]
        }
      }
    }
  ]);
  res.json(result[0]);
});


// API 2: Churn by Contract
app.get("/api/churn-by-contract", async (req, res) => {
  const result = await Customer.aggregate([
    {
      $group: {
        _id: "$Contract",
        totalCustomers: { $sum: 1 },
        churnedCustomers: {
          $sum: {
            $cond: [{ $eq: ["$Churn", "Yes"] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        contractType: "$_id",
        churnRate: {
          $multiply: [
            { $divide: ["$churnedCustomers", "$totalCustomers"] },
            100
          ]
        }
      }
    }
  ]);
  res.json(result);
});


// API 3: Revenue Loss
app.get("/api/revenue-loss", async (req, res) => {
  const result = await Customer.aggregate([
    { $match: { Churn: "Yes" } },
    {
      $group: {
        _id: null,
        monthlyRevenueLost: { $sum: "$MonthlyCharges" },
        totalRevenueLost: { $sum: "$TotalCharges" }
      }
    }
  ]);
  res.json(result[0]);
});


app.listen(3000, () => {
  console.log("Server running on port 3000");
});