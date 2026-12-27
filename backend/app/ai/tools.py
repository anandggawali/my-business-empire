"""Validated function-calling tool schemas for AI-to-engine communication.

AI proposes actions; the deterministic economy engine validates & executes them.
"""

from __future__ import annotations

AI_TOOL_SCHEMAS = [
    {
        "name": "check_product_price",
        "description": "Look up the current selling price and cost price of a product in the player's shop.",
        "parameters": {
            "type": "object",
            "properties": {"product_id": {"type": "string"}},
            "required": ["product_id"],
        },
    },
    {
        "name": "check_inventory",
        "description": "Check available stock count for a product.",
        "parameters": {
            "type": "object",
            "properties": {"product_id": {"type": "string"}},
            "required": ["product_id"],
        },
    },
    {
        "name": "calculate_discount",
        "description": "Compute exact discounted price and resulting profit/loss.",
        "parameters": {
            "type": "object",
            "properties": {
                "product_id": {"type": "string"},
                "discount_amount": {"type": "number"},
            },
            "required": ["product_id", "discount_amount"],
        },
    },
    {
        "name": "propose_counteroffer",
        "description": "Propose a counteroffer unit price during negotiation.",
        "parameters": {
            "type": "object",
            "properties": {
                "product_id": {"type": "string"},
                "unit_price": {"type": "number"},
                "quantity": {"type": "integer"},
            },
            "required": ["product_id", "unit_price", "quantity"],
        },
    },
    {
        "name": "finalize_sale",
        "description": "Request player confirmation to complete a validated sale transaction.",
        "parameters": {
            "type": "object",
            "properties": {
                "product_id": {"type": "string"},
                "unit_price": {"type": "number"},
                "quantity": {"type": "integer"},
            },
            "required": ["product_id", "unit_price", "quantity"],
        },
    },
    {
        "name": "update_satisfaction",
        "description": "Record a customer satisfaction delta based on service quality.",
        "parameters": {
            "type": "object",
            "properties": {
                "delta": {"type": "integer", "minimum": -15, "maximum": 15},
            },
            "required": ["delta"],
        },
    },
]
