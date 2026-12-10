# =====================================================================
# PS3: Replication and extension of
# Bloom, Sadun & Van Reenen (2015), "Do Private Equity Owned Firms Have
# Better Management Practices?", AER: Papers & Proceedings 105(5): 442-446
#
# PART 1  Replication: Table 2, Table 3, Figure 1, Figure 2
# PART 2  Extension:   firm fixed effects, direction split, Hausman test
# PART 3  Robustness:  pooled PE gap across samples and specifications
#
# Data: authors' replication package (openICPSR 113354), petopost.dta
# Run from the "code" folder. Packages: haven, sandwich, lmtest.
# Outputs: printed tables, figure1.png, figure2.png, extension_results.csv
# =====================================================================

library(haven)     # read the Stata data file
library(sandwich)  # clustered standard errors
library(lmtest)    # coeftest(): coefficients with those standard errors

d <- read_dta("../Replication package (openICPSR 113354)/PE/petopost.dta")

# Country, industry (3-digit SIC), interviewer and year are categories: make them factors
d$cty     <- factor(d$cty)
d$sic     <- factor(d$sic_survey)
d$analyst <- factor(d$analyst)
d$yr      <- factor(d$year)


# #####################################################################
# PART 1: REPLICATION
# #####################################################################

# Helper: show coefficients with standard errors clustered by firm (same as Stata's cluster())
clustered <- function(model) {
  coeftest(model, vcov = vcovCL(model, cluster = ~account_id, type = "HC1"))
}


# ---------------------------------------------------------------
# Table 2: management score on ownership type (PE is the omitted base)
# ---------------------------------------------------------------

# (1) No controls
t2_1 <- lm(zmanagement ~ o_founder + o_famceo + o_famextceo + o_dispersed +
             o_private + o_gov + o_other + o_managers, data = d)

# (2) + country and industry dummies
t2_2 <- lm(zmanagement ~ o_founder + o_famceo + o_famextceo + o_dispersed +
             o_private + o_gov + o_other + o_managers +
             cty + sic, data = d)

# (3) + firm controls (size, age, share with a degree) and survey noise controls
#     (the "m" variables are dummies for a missing value of that control)
t2_3 <- lm(zmanagement ~ o_founder + o_famceo + o_famextceo + o_dispersed +
             o_private + o_gov + o_other + o_managers +
             cty + sic +
             lemp_firm + lemp_firmm + lfirmage + lfirmagem + ldegree_t + ldegree_tm +
             analyst + reliability + reliability_miss + i_comptenure + i_comptenure_miss +
             i_seniority + i_seniority_miss + duration + duration_miss, data = d)

own <- c("o_founder", "o_famceo", "o_famextceo", "o_dispersed",
         "o_private", "o_gov", "o_other", "o_managers")

table2 <- cbind(clustered(t2_1)[own, 1:2],
                clustered(t2_2)[own, 1:2],
                clustered(t2_3)[own, 1:2])
colnames(table2) <- c("b (1)", "se (1)", "b (2)", "se (2)", "b (3)", "se (3)")
print(round(table2, 3))
cat("N:", nobs(t2_1), nobs(t2_2), nobs(t2_3), "\n")
cat("Adjusted R2:", round(c(summary(t2_1)$adj.r.squared,
                            summary(t2_2)$adj.r.squared,
                            summary(t2_3)$adj.r.squared), 3), "\n")


# ---------------------------------------------------------------
# Table 3: PE vs all other firms, by area of management and decentralisation
# Same controls as Table 2 column 3; columns 4 and 5 also control for zcount
# ---------------------------------------------------------------

controls <- "cty + sic + lemp_firm + lemp_firmm + lfirmage + lfirmagem + ldegree_t + ldegree_tm +
  analyst + reliability + reliability_miss + i_comptenure + i_comptenure_miss +
  i_seniority + i_seniority_miss + duration + duration_miss"

t3_1 <- lm(as.formula(paste("zallops      ~ o_pe +", controls)), data = d)            # operations
t3_2 <- lm(as.formula(paste("ztargets     ~ o_pe +", controls)), data = d)            # targets
t3_3 <- lm(as.formula(paste("zpeople      ~ o_pe +", controls)), data = d)            # incentives
t3_4 <- lm(as.formula(paste("zorg_inputs  ~ o_pe + zcount +", controls)), data = d)   # decentralisation: hiring, investment
t3_5 <- lm(as.formula(paste("zorg_demand  ~ o_pe + zcount +", controls)), data = d)   # decentralisation: sales, products

table3 <- sapply(list(t3_1, t3_2, t3_3, t3_4, t3_5),
                 function(m) c(clustered(m)["o_pe", 1:2], N = nobs(m)))
colnames(table3) <- c("Operations", "Targets", "Incentives", "Decent. inputs", "Decent. demand")
print(round(table3, 3))


# ---------------------------------------------------------------
# Figure 1: distribution of the management score by ownership type
# (the paper labels the y axis "Management score"; it is actually the density)
# ---------------------------------------------------------------

png("figure1.png", width = 800, height = 550)
plot(density(d$management[d$own == "f_pe"]), lwd = 3, lty = 1,
     xlim = c(1, 5), ylim = c(0, 0.8),
     main = "Figure 1: Distribution of management scores", xlab = "Management score", ylab = "Density")
lines(density(d$management[d$own == "e_dispersed"]), lwd = 3, lty = 3)
lines(density(d$management[d$own == "c_familyceo"]), lwd = 3, lty = 4)
lines(density(d$management[d$own != "f_pe"]),        lwd = 2, lty = 2)
legend("topleft", lwd = c(3, 3, 3, 2), lty = c(1, 3, 4, 2),
       legend = c("PE", "Dispersed shareholders", "Family CEO", "All except PE"))
invisible(dev.off())


# ---------------------------------------------------------------
# Figure 2: average management score by ownership type,
# raw and after removing country and industry effects
# ---------------------------------------------------------------

d2 <- d[d$ownership != "Other", ]
fe <- lm(management ~ cty + sic, data = d2)
d2$management_adj <- resid(fe) + mean(d2$management)   # residual + overall mean

raw <- tapply(d2$management,     d2$ownership, mean)
adj <- tapply(d2$management_adj, d2$ownership, mean)
fig2 <- cbind(Raw = raw, Adjusted = adj)
fig2 <- fig2[order(fig2[, "Raw"]), ]                    # same ordering as the paper (by raw mean)
print(round(fig2, 2))

png("figure2.png", width = 800, height = 600)
par(mar = c(5, 13, 3, 2))
barplot(t(fig2), beside = TRUE, horiz = TRUE, las = 1,
        col = c("black", "grey70"), xlim = c(2.4, 3.3), xpd = FALSE,
        main = "Figure 2: Average management scores by ownership",
        xlab = "Average management score")
legend("bottomright", fill = c("black", "grey70"),
       legend = c("Raw data", "Country and industry controls"))
invisible(dev.off())


# #####################################################################
# PART 2 AND 3: EXTENSION AND ROBUSTNESS
# Question: is the PE management gap a treatment effect or selection
# (PE funds buying firms that were already well managed)?
# Idea: some firms were interviewed more than once and changed PE status in between.
# Comparing the SAME firm with and without PE (firm fixed effects) removes every
# firm characteristic that does not change over time, including "PE picks good firms".
# #####################################################################

# Controls as in Table 2, column 3
firm  <- "lemp_firm + lemp_firmm + lfirmage + lfirmagem + ldegree_t + ldegree_tm"
noise <- "analyst + reliability + reliability_miss + i_comptenure + i_comptenure_miss +
          i_seniority + i_seniority_miss + duration + duration_miss"

# PE coefficient, firm-clustered SE, 95% confidence interval and N.
# type = "HC1": Stata's small-sample correction, used for regressions WITHOUT firm dummies.
# type = "HC0": only the G/(G-1) cluster correction. Used WITH firm dummies, because the
#   firm dummies are nested in the clusters and must not be counted as extra parameters
#   (same as Stata's xtreg, fe vce(cluster)). HC1 would overstate the SE here.
pe_gap <- function(model, type = "HC1") {
  ct <- coeftest(model, vcov = vcovCL(model, cluster = ~account_id, type = type))
  b  <- ct["o_pe", 1]
  se <- ct["o_pe", 2]
  round(c(gap = b, se = se, p = ct["o_pe", 4],
          ci_low = b - 1.96 * se, ci_high = b + 1.96 * se, N = nobs(model)), 3)
}


# ===============================================================
# PART 2: main extension, firm fixed effects
# ===============================================================

# Keep firms interviewed more than once (only they can show a change over time)
n_int <- table(d$account_id)
p <- d[d$account_id %in% names(n_int[n_int > 1]), ]
p$firm_id <- factor(p$account_id)

# Which firms change PE status, and in which direction?
p <- p[order(p$account_id, p$year), ]
first_pe <- tapply(p$o_pe, p$account_id, function(x) x[1])                  # PE at first interview?
switcher <- tapply(p$o_pe, p$account_id, function(x) length(unique(x)) > 1)  # PE status ever changes?
into_pe  <- names(switcher[switcher & first_pe == 0])   # non-PE first, PE later
out_pe   <- names(switcher[switcher & first_pe == 1])   # PE first, non-PE later

cat("Firms interviewed more than once:", length(switcher), "\n")
cat("PE status changes:", sum(switcher), "(into PE:", length(into_pe),
    "| out of PE:", length(out_pe), ")\n")

# How often does the reported ownership TYPE change? (a hint of measurement error in X)
own_change <- tapply(p$ownership, p$account_id, function(x) length(unique(x)) > 1)
cat("Share of re-interviewed firms reporting a different ownership type:",
    round(mean(own_change), 3), "\n\n")

# A1. Pooled OLS on the SAME sample (country, industry and year dummies, all controls)
pooled <- lm(as.formula(paste("zmanagement ~ o_pe + yr + cty + sic +", firm, "+", noise)), data = p)

# A2. Firm fixed effects: firm dummies replace country and industry dummies
#     (a firm never changes country or industry, so those are absorbed by the firm dummy)
fe_formula <- as.formula(paste("zmanagement ~ o_pe + yr + firm_id +", firm, "+", noise))
fe     <- lm(fe_formula, data = p)

# A3. Direction: identify the effect only from firms moving INTO PE, or only OUT of PE
#     (each time we drop the switchers of the other direction)
fe_in  <- lm(fe_formula, data = p[!(p$account_id %in% out_pe), ])
fe_out <- lm(fe_formula, data = p[!(p$account_id %in% into_pe), ])

partA <- rbind(
  "A1 Pooled OLS, re-interviewed firms"  = pe_gap(pooled),
  "A2 Firm FE, re-interviewed firms"     = pe_gap(fe,     type = "HC0"),
  "A3a Firm FE, switches into PE only"   = pe_gap(fe_in,  type = "HC0"),
  "A3b Firm FE, switches out of PE only" = pe_gap(fe_out, type = "HC0")
)
print(partA)

# A4. Hausman test, regression form:
#     y_it = x_it' beta + wbar_i' xi + error, estimated by pooled OLS.
#     Adding the firm means of all time-varying regressors makes beta equal to the FE estimate.
#     H0: xi_PE = 0 means PE ownership is uncorrelated with the firm effect alpha_i
#     (no selection on time-invariant firm quality).
X <- model.matrix(as.formula(paste("~ o_pe + yr +", firm, "+", noise)), data = p)[, -1]
X_bar <- apply(X, 2, function(col) ave(col, p$account_id))      # firm means
colnames(X_bar) <- paste0("mean_", colnames(X))
hausman <- lm(zmanagement ~ X + X_bar + cty + sic, data = p)
h <- coeftest(hausman, vcov = vcovCL(hausman, cluster = ~account_id, type = "HC1"))
cat("\nHausman (regression form): PE coefficient", round(h["Xo_pe", 1], 4),
    "(must equal the FE estimate in A2)\n")
cat("xi on mean PE:", round(h["X_barmean_o_pe", 1], 3),
    "| SE", round(h["X_barmean_o_pe", 2], 3),
    "| p-value", round(h["X_barmean_o_pe", 4], 3), "\n\n")


# ===============================================================
# PART 3: robustness checks of the paper's result (pooled OLS, full sample)
# PE vs all other firms, Table 2 column 3 controls
# ===============================================================

full_spec <- as.formula(paste("zmanagement ~ o_pe + cty + sic +", firm, "+", noise))

developed <- c("Australia", "Canada", "France", "Germany", "Greece", "Republic of Ireland",
               "Italy", "Japan", "New Zealand", "Poland", "Portugal", "Singapore",
               "Spain", "Sweden", "United Kingdom", "United States")
d$developed <- d$country %in% developed

base    <- lm(full_spec, data = d)
dev     <- lm(full_spec, data = d[d$developed, ])
devng   <- lm(full_spec, data = d[!d$developed, ])
no_firm <- lm(as.formula(paste("zmanagement ~ o_pe + cty + sic +", noise)), data = d)  # drop "bad controls"
late    <- lm(full_spec, data = d[d$year >= 2013, ])

partB <- rbind(
  "B0 Baseline (all firms)"         = pe_gap(base),
  "B1 Developed countries"          = pe_gap(dev),
  "B2 Developing countries"         = pe_gap(devng),
  "B3 Without firm controls"        = pe_gap(no_firm),
  "B4 Waves 2013-2014 only"         = pe_gap(late)
)
print(partB)
cat("PE firms: developed", sum(d$o_pe[d$developed]), "| developing", sum(d$o_pe[!d$developed]), "\n")

write.csv(rbind(partA, partB), "extension_results.csv")
