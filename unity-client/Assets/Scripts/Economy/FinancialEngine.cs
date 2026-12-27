using System;
using UnityEngine;

namespace MyBusinessEmpire.Economy
{
    [Serializable]
    public struct ProfitBreakdown
    {
        public decimal Revenue;
        public decimal CostOfGoods;
        public decimal VariableExpenses;
        public decimal GrossProfit;
        public decimal GrossMarginPct;
        public decimal TaxAmount;
        public decimal NetProfit;
        public bool IsLoss;
        public string LossReasonKey;
    }

    /// <summary>
    /// Deterministic C# Decimal mirror of backend/app/engine/finance.py.
    /// The AI/LLM layer MUST NEVER modify balances or invent prices directly.
    /// </summary>
    public static class FinancialEngine
    {
        public static decimal RoundMoney(decimal value) =>
            Math.Round(value, 2, MidpointRounding.AwayFromZero);

        public static ProfitBreakdown CalculateUnitProfit(
            decimal sellingPrice,
            decimal costPrice,
            decimal variableExpense = 0m,
            decimal discount = 0m,
            decimal taxRatePct = 5m)
        {
            if (sellingPrice < 0 || costPrice < 0 || variableExpense < 0 || discount < 0)
                throw new ArgumentException("Monetary values cannot be negative.");
            if (discount > sellingPrice)
                throw new ArgumentException("Discount cannot exceed selling price.");

            decimal revenue = RoundMoney(sellingPrice - discount);
            decimal gross = RoundMoney(revenue - costPrice - variableExpense);
            decimal margin = revenue > 0 ? RoundMoney((gross / revenue) * 100m) : 0m;
            decimal tax = gross > 0 ? RoundMoney(gross * taxRatePct / 100m) : 0m;
            decimal net = RoundMoney(gross - tax);

            string reason = null;
            if (gross < 0)
            {
                if (discount > 0 && (sellingPrice - costPrice - variableExpense) >= 0)
                    reason = "loss_reason_excessive_discount";
                else if (revenue < costPrice)
                    reason = "loss_reason_sold_below_cost";
                else
                    reason = "loss_reason_high_variable_cost";
            }

            return new ProfitBreakdown
            {
                Revenue = revenue,
                CostOfGoods = costPrice,
                VariableExpenses = variableExpense,
                GrossProfit = gross,
                GrossMarginPct = margin,
                TaxAmount = tax,
                NetProfit = net,
                IsLoss = net < 0,
                LossReasonKey = reason
            };
        }

        public static string FormatINR(decimal amount)
        {
            var ci = new System.Globalization.CultureInfo("en-IN");
            return (amount < 0 ? "-₹" : "₹") + Math.Abs(amount).ToString("#,##0.##", ci);
        }
    }
}
