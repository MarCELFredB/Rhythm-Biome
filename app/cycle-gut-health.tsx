import { StyleSheet, View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, Typography, Spacing, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function CycleGutHealthScreen() {
    const router = useRouter();
    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Your Cycle & Gut Health</Text>

                <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.recovery, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.lg, justifyContent: 'center' }}
                    onPress={() => router.push('/food-guide')}
                >
                    <Ionicons name="nutrition" size={20} color={Colors.background} />
                    <Text style={{ color: Colors.background, fontWeight: '600', fontSize: 15 }}>Browse Food Guide</Text>
                </TouchableOpacity>

                <Text style={styles.intro}>
                    Did you know your digestive system changes throughout your menstrual cycle?
                    Understanding this connection can help you feel better all month long.
                </Text>

                {/* The Connection */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="link" size={24} color={Colors.recovery} />
                        <Text style={styles.sectionTitle}>The Menstrual-Gut Connection</Text>
                    </View>
                    <Text style={styles.bodyText}>
                        Your hormones don't just affect your mood and energy—they directly impact your digestive system.
                        Estrogen and progesterone influence gut motility, sensitivity, and even your gut microbiome.
                        This is why you might experience bloating one week and digestive upset another.
                    </Text>
                </View>

                {/* Week-by-Week Guide */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Understanding Your Phases</Text>

                    {/* Follicular Phase */}
                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.recovery }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Follicular Phase (Days 1-14)</Text>
                            <Text style={styles.phaseDesc}>
                                After your period, estrogen rises and your gut is generally more tolerant.
                                This is often when you feel your best digestively.
                            </Text>
                        </View>
                    </View>

                    {/* Ovulation */}
                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.chart1 }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Ovulation (Day 14)</Text>
                            <Text style={styles.phaseDesc}>
                                Peak estrogen and energy levels. Your digestion is typically at its strongest.
                            </Text>
                        </View>
                    </View>

                    {/* Luteal Phase */}
                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.warning }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Luteal Phase (Days 15-28)</Text>
                            <Text style={styles.phaseDesc}>
                                Progesterone slows digestion, which can lead to bloating and constipation.
                                This is when you're most sensitive to certain foods.
                            </Text>
                            <Text style={styles.symptomText}>Common: Bloating, gas, constipation</Text>
                        </View>
                    </View>

                    {/* Menstrual Phase */}
                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.strain }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Menstrual Phase (Days 1-5)</Text>
                            <Text style={styles.phaseDesc}>
                                Prostaglandins can speed up your gut, sometimes causing cramping and loose stools.
                                Your gut is more sensitive to irritants during this time.
                            </Text>
                            <Text style={styles.symptomText}>Common: Cramping, diarrhea, nausea</Text>
                        </View>
                    </View>
                </View>

                {/* Foods to Watch */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="restaurant" size={24} color={Colors.warning} />
                        <Text style={styles.sectionTitle}>Foods That May Affect You</Text>
                    </View>

                    <View style={styles.foodCard}>
                        <Text style={styles.foodTitle}>During Luteal Phase (Days 15-28)</Text>
                        <Text style={styles.foodDesc}>
                            Your slower digestion can make these foods trigger bloating:
                        </Text>
                        <Text style={styles.foodList}>
                            • Wheat, onions, garlic (FODMAPs){'\n'}
                            • Beans and legumes{'\n'}
                            • Apples, pears (high fructose){'\n'}
                            • Salty processed foods{'\n'}
                            • High-sugar snacks
                        </Text>
                        <Text style={styles.tip}>
                            💡 Try: Gentle fiber (oats, chia), magnesium-rich foods, staying hydrated
                        </Text>
                    </View>

                    <View style={styles.foodCard}>
                        <Text style={styles.foodTitle}>During Your Period (Days 1-5)</Text>
                        <Text style={styles.foodDesc}>
                            These can irritate your sensitive gut:
                        </Text>
                        <Text style={styles.foodList}>
                            • Caffeine (speeds up already fast gut){'\n'}
                            • Alcohol{'\n'}
                            • Spicy foods{'\n'}
                            • Dairy (if you're sensitive){'\n'}
                            • Sugar and processed foods
                        </Text>
                        <Text style={styles.tip}>
                            💡 Try: Ginger tea, omega-3 rich fish, gentle foods (bananas, rice)
                        </Text>
                    </View>
                </View>

                {/* Alcohol Effects by Phase */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="wine" size={24} color={Colors.strain} />
                        <Text style={styles.sectionTitle}>Alcohol & Your Cycle</Text>
                    </View>
                    <Text style={styles.bodyText}>
                        Your body processes alcohol differently depending on where you are in your cycle.
                    </Text>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.strain }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Menstrual (Days 1-5)</Text>
                            <Text style={styles.phaseDesc}>
                                Alcohol worsens cramps by increasing prostaglandin production and inflammation.
                                It also dehydrates you when you're already losing fluids.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.recovery }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Follicular (Days 6-13)</Text>
                            <Text style={styles.phaseDesc}>
                                Better tolerance as estrogen rises, but alcohol still disrupts sleep quality
                                and can affect your gut lining.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.chart1 }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Ovulation (Day 14)</Text>
                            <Text style={styles.phaseDesc}>
                                Your highest tolerance window. Estrogen peaks provide some protective effects,
                                but moderation is still key.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.warning }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Luteal (Days 15-28)</Text>
                            <Text style={styles.phaseDesc}>
                                Alcohol worsens PMS symptoms, depletes magnesium (which you need most now),
                                disrupts sleep, and increases anxiety. Your liver processes alcohol more slowly
                                during this phase.
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Caffeine Effects by Phase */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="cafe" size={24} color={Colors.chart3} />
                        <Text style={styles.sectionTitle}>Caffeine & Your Cycle</Text>
                    </View>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.strain }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Menstrual (Days 1-5)</Text>
                            <Text style={styles.phaseDesc}>
                                Caffeine constricts blood vessels and can worsen cramping. It also stimulates
                                your gut, which is already overactive from prostaglandins, potentially
                                worsening diarrhea.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.recovery }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Follicular & Ovulation (Days 6-14)</Text>
                            <Text style={styles.phaseDesc}>
                                Your best caffeine tolerance window. Estrogen supports stable energy levels
                                and your gut handles stimulants well.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.phaseCard}>
                        <View style={[styles.phaseDot, { backgroundColor: Colors.warning }]} />
                        <View style={styles.phaseContent}>
                            <Text style={styles.phaseTitle}>Luteal (Days 15-28)</Text>
                            <Text style={styles.phaseDesc}>
                                Caffeine can worsen anxiety, breast tenderness, and sleep disruption.
                                Your body metabolises caffeine more slowly due to progesterone.
                                Consider switching to green tea or limiting to one cup before noon.
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Sugar Effects */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="ice-cream" size={24} color={Colors.hrv} />
                        <Text style={styles.sectionTitle}>Sugar & Your Cycle</Text>
                    </View>
                    <Text style={styles.bodyText}>
                        Sugar cravings are strongest in the luteal phase due to falling serotonin, but
                        giving in can make symptoms worse.
                    </Text>

                    <View style={styles.foodCard}>
                        <Text style={styles.foodTitle}>How Sugar Affects Each Phase</Text>
                        <Text style={styles.foodList}>
                            • <Text style={styles.bold}>Luteal:</Text> Drives prostaglandin production (worse cramps later).
                            Insulin resistance increases naturally, causing blood sugar crashes that worsen mood swings{'\n'}
                            • <Text style={styles.bold}>Menstrual:</Text> Inflammatory, increases pain perception and bloating.
                            Feeds gut bacteria that produce gas{'\n'}
                            • <Text style={styles.bold}>Follicular/Ovulation:</Text> Better tolerated, but still causes
                            energy crashes
                        </Text>
                        <Text style={styles.tip}>
                            💡 Try: Dark chocolate, dates, berries, or sweet potato to satisfy cravings
                            with steadier blood sugar
                        </Text>
                    </View>
                </View>

                {/* Dairy Effects */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="water" size={24} color={Colors.textSecondary} />
                        <Text style={styles.sectionTitle}>Dairy & Your Cycle</Text>
                    </View>

                    <View style={styles.foodCard}>
                        <Text style={styles.foodTitle}>The Dairy Dilemma</Text>
                        <Text style={styles.foodDesc}>
                            Dairy affects people very differently. Some find it soothing, others find it
                            inflammatory.
                        </Text>
                        <Text style={styles.foodList}>
                            • <Text style={styles.bold}>Calcium benefits:</Text> Can reduce PMS symptoms by up to 50% in some studies{'\n'}
                            • <Text style={styles.bold}>Casein sensitivity:</Text> The A1 casein protein in most cow's milk can trigger
                            gut inflammation and bloating{'\n'}
                            • <Text style={styles.bold}>Lactose:</Text> Tolerance can fluctuate across your cycle as gut motility changes{'\n'}
                            • <Text style={styles.bold}>Menstrual phase:</Text> Most likely to cause issues due to gut sensitivity
                        </Text>
                        <Text style={styles.tip}>
                            💡 Try: Yogurt or kefir (easier to digest), goat/sheep dairy (A2 casein),
                            or calcium-rich alternatives like leafy greens and fortified plant milks
                        </Text>
                    </View>
                </View>

                {/* FODMAP Foods */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="leaf" size={24} color={Colors.recovery} />
                        <Text style={styles.sectionTitle}>FODMAPs & Your Cycle</Text>
                    </View>
                    <Text style={styles.bodyText}>
                        FODMAPs are fermentable carbohydrates that can cause gas, bloating, and pain.
                        Your sensitivity to them increases significantly in the luteal phase when gut
                        transit slows down.
                    </Text>

                    <View style={styles.foodCard}>
                        <Text style={styles.foodTitle}>High FODMAP Foods to Watch</Text>
                        <Text style={styles.foodList}>
                            • <Text style={styles.bold}>Fructans:</Text> Wheat, onions, garlic, artichokes{'\n'}
                            • <Text style={styles.bold}>Galactans:</Text> Beans, lentils, chickpeas{'\n'}
                            • <Text style={styles.bold}>Polyols:</Text> Apples, pears, stone fruits, mushrooms{'\n'}
                            • <Text style={styles.bold}>Fructose:</Text> Honey, mango, watermelon{'\n'}
                            • <Text style={styles.bold}>Lactose:</Text> Milk, soft cheeses, ice cream
                        </Text>
                    </View>

                    <View style={styles.foodCard}>
                        <Text style={styles.foodTitle}>Low FODMAP Swaps for Luteal Phase</Text>
                        <Text style={styles.foodList}>
                            • Onion/garlic → Chives, garlic-infused oil, spring onion greens{'\n'}
                            • Wheat bread → Sourdough (fermentation reduces FODMAPs) or rice{'\n'}
                            • Apples → Blueberries, strawberries, oranges{'\n'}
                            • Beans → Firm tofu, eggs, small portions of canned lentils{'\n'}
                            • Milk → Lactose-free milk, oat milk
                        </Text>
                        <Text style={styles.tip}>
                            💡 You don't need to avoid FODMAPs all month — just consider reducing them
                            during your luteal phase (days 15-28) when bloating is most likely
                        </Text>
                    </View>
                </View>

                {/* The Science */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="flask" size={24} color={Colors.sleep} />
                        <Text style={styles.sectionTitle}>The Science Behind It</Text>
                    </View>
                    <Text style={styles.bodyText}>
                        <Text style={styles.bold}>Progesterone</Text> relaxes smooth muscle throughout your body,
                        including your intestines. This slows down digestion and can double your gut transit time.
                        {'\n\n'}
                        <Text style={styles.bold}>Prostaglandins</Text> are hormones that help shed your uterine lining,
                        but they also affect your intestines, causing cramping and speeding up bowel movements.
                        {'\n\n'}
                        <Text style={styles.bold}>Your microbiome</Text> actually helps regulate your hormones!
                        A healthy gut supports better hormonal balance throughout your cycle.
                    </Text>
                </View>

                {/* Helpful Tips */}
                <View style={styles.tipSection}>
                    <Text style={styles.tipSectionTitle}>💚 Tips for Feeling Better</Text>
                    <Text style={styles.tipItem}>
                        📊 Track your symptoms to identify your personal triggers
                    </Text>
                    <Text style={styles.tipItem}>
                        🥗 Adjust your diet based on where you are in your cycle
                    </Text>
                    <Text style={styles.tipItem}>
                        💧 Stay hydrated, especially in your luteal phase
                    </Text>
                    <Text style={styles.tipItem}>
                        🧘 Manage stress—it affects both hormones and digestion
                    </Text>
                    <Text style={styles.tipItem}>
                        💊 Consider magnesium for luteal phase bloating
                    </Text>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        Remember: Everyone's body is different. Use this as a guide to understand
                        your own patterns and find what works best for you.
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: Spacing.lg,
        paddingBottom: 100,
    },
    title: {
        ...Typography.title,
        fontSize: 28,
        marginBottom: Spacing.md,
    },
    intro: {
        ...Typography.body,
        fontSize: 16,
        lineHeight: 24,
        marginBottom: Spacing.xl,
        color: Colors.textSecondary,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.md,
    },
    sectionTitle: {
        ...Typography.body,
        fontSize: 20,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    bodyText: {
        ...Typography.body,
        fontSize: 15,
        lineHeight: 24,
        color: Colors.textSecondary,
    },
    bold: {
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    phaseCard: {
        flexDirection: 'row',
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    phaseDot: {
        width: 12,
        height: 12,
        borderRadius: BorderRadius.full,
        marginTop: 4,
        marginRight: Spacing.md,
    },
    phaseContent: {
        flex: 1,
    },
    phaseTitle: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    phaseDesc: {
        ...Typography.body,
        fontSize: 14,
        lineHeight: 20,
        color: Colors.textSecondary,
    },
    symptomText: {
        ...Typography.caption,
        fontSize: 12,
        marginTop: Spacing.sm,
        fontStyle: 'italic',
        color: Colors.warning,
    },
    foodCard: {
        backgroundColor: Colors.surfaceElevated,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    foodTitle: {
        ...Typography.body,
        fontSize: 16,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    foodDesc: {
        ...Typography.body,
        fontSize: 14,
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
    },
    foodList: {
        ...Typography.body,
        fontSize: 14,
        lineHeight: 22,
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    tip: {
        ...Typography.body,
        fontSize: 13,
        lineHeight: 20,
        color: Colors.recovery,
        backgroundColor: Colors.surface,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
    },
    tipSection: {
        backgroundColor: Colors.cardBackground,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    tipSectionTitle: {
        ...Typography.body,
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    tipItem: {
        ...Typography.body,
        fontSize: 14,
        lineHeight: 24,
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
    },
    footer: {
        backgroundColor: Colors.surfaceElevated,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    footerText: {
        ...Typography.body,
        fontSize: 13,
        lineHeight: 20,
        textAlign: 'center',
        color: Colors.textSecondary,
        fontStyle: 'italic',
    },
});
