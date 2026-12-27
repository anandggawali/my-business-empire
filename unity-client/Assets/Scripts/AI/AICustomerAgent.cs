using UnityEngine;

namespace MyBusinessEmpire.AI
{
    public enum CustomerPersonalityType
    {
        Bargainer, BudgetConscious, Premium, Impatient, Loyal, Confused,
        BulkPurchaser, Difficult, FirstTime, Returning, PriceSensitive, QualityConscious
    }

    /// <summary>
    /// Represents an AI customer NPC walking into the 3D shop.
    /// Negotiation decisions are resolved authoritatively on the FastAPI backend.
    /// </summary>
    public class AICustomerAgent : MonoBehaviour
    {
        public string customerId;
        public string displayName;
        public CustomerPersonalityType personality;
        public string requestedProductId;
        public int requestedQuantity = 1;
        public float voicePitch = 1.0f;
        public float voiceRate = 1.0f;
    }
}
