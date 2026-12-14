# =====================================================================
# PS4 website: export every number shown on the site
#
# Reads the PS3 data (petopost.dta) and the PS3 extension output
# (code/extension_results.csv), repeats the PS3 replication regressions
# (same specifications as code/ps3_analysis.R) and writes:
#   ../docs/data.js            the data the website loads
#   check_values.txt           a plain list of every number, for checking
#
# Run from the "website" folder: Rscript export_data.R
# Packages: haven, sandwich, lmtest, jsonlite. No random numbers.
# Does not modify any file in code/ or in the data folder.
# =====================================================================

library(haven)
library(sandwich)
library(lmtest)
library(jsonlite)

d <- read_dta("../Replication package (openICPSR 113354)/PE/petopost.dta")
d$cty     <- factor(d$cty)
d$sic     <- factor(d$sic_survey)
d$analyst <- factor(d$analyst)

clustered <- function(model) {
  coeftest(model, vcov = vcovCL(model, cluster = ~account_id, type = "HC1"))
}

# ---------------------------------------------------------------
# Table 2 (same three specifications as code/ps3_analysis.R)
# ---------------------------------------------------------------
own_terms <- "o_founder + o_famceo + o_famextceo + o_dispersed + o_private + o_gov + o_other + o_managers"
spec <- c(
  paste("zmanagement ~", own_terms),
  paste("zmanagement ~", own_terms, "+ cty + sic"),
  paste("zmanagement ~", own_terms, "+ cty + sic +",
        "lemp_firm + lemp_firmm + lfirmage + lfirmagem + ldegree_t + ldegree_tm +",
        "analyst + reliability + reliability_miss + i_comptenure + i_comptenure_miss +",
        "i_seniority + i_seniority_miss + duration + duration_miss")
)
models <- lapply(spec, function(f) lm(as.formula(f), data = d))

own <- c("o_founder", "o_famceo", "o_famextceo", "o_dispersed",
         "o_private", "o_gov", "o_other", "o_managers")
own_label <- c("Founder owned",   # o_founder covers founder CEO and external CEO
"Family owned, family CEO",
               "Family owned, external CEO", "Dispersed shareholders",
               "Private individuals", "Government", "Other", "Managers")

table2 <- lapply(seq_along(models), function(j) {
  ct <- clustered(models[[j]])
  list(b  = unname(round(ct[own, 1], 3)),
       se = unname(round(ct[own, 2], 3)),
       N  = nobs(models[[j]]),
       adj_r2 = round(summary(models[[j]])$adj.r.squared, 3))
})

# ---------------------------------------------------------------
# Figure 2: average score by ownership, raw and country/industry adjusted
# ---------------------------------------------------------------
d2 <- d[d$ownership != "Other", ]
fe <- lm(management ~ cty + sic, data = d2)
d2$management_adj <- resid(fe) + mean(d2$management)
raw <- tapply(d2$management,     d2$ownership, mean)
adj <- tapply(d2$management_adj, d2$ownership, mean)
n_own <- tapply(d2$management,   d2$ownership, length)
ord <- order(raw)
fig2 <- list(group = names(raw)[ord],
             raw = unname(round(raw[ord], 2)),
             adjusted = unname(round(adj[ord], 2)),
             n = unname(as.integer(n_own[ord])))

# ---------------------------------------------------------------
# Figure 1: density of the management score (same curves as PS3 Figure 1,
# evaluated on a fixed grid from 1 to 5 so the site can draw them)
# ---------------------------------------------------------------
dens <- function(x) {
  bw <- density(x)$bw                      # same bandwidth as the PS3 figure
  k  <- density(x, bw = bw, from = 1, to = 5, n = 81)
  round(k$y, 4)
}
fig1 <- list(
  x = round(seq(1, 5, length.out = 81), 2),
  series = list(
    list(name = "Private equity",         y = dens(d$management[d$own == "f_pe"])),
    list(name = "Dispersed shareholders", y = dens(d$management[d$own == "e_dispersed"])),
    list(name = "Family owned, family CEO", y = dens(d$management[d$own == "c_familyceo"])),
    list(name = "All except PE",          y = dens(d$management[d$own != "f_pe"]))
  ),
  mean_pe    = round(mean(d$management[d$own == "f_pe"]), 2),
  mean_other = round(mean(d$management[d$own != "f_pe"]), 2)
)

# ---------------------------------------------------------------
# Counts used in the text (same definitions as code/ps3_analysis.R)
# ---------------------------------------------------------------
n_int <- table(d$account_id)
p <- d[d$account_id %in% names(n_int[n_int > 1]), ]
p <- p[order(p$account_id, p$year), ]
first_pe <- tapply(p$o_pe, p$account_id, function(x) x[1])
switcher <- tapply(p$o_pe, p$account_id, function(x) length(unique(x)) > 1)

own_change <- tapply(p$ownership, p$account_id, function(x) length(unique(x)) > 1)

counts <- list(
  interviews    = nrow(d),
  firms         = length(unique(d$account_id)),
  countries     = length(unique(d$country)),
  pe_interviews = sum(d$o_pe),
  year_min      = min(d$year),
  year_max      = max(d$year),
  reinterviewed_firms = length(switcher),
  pe_switches   = sum(switcher),
  into_pe       = sum(switcher & first_pe == 0),
  out_of_pe     = sum(switcher & first_pe == 1),
  share_ownership_type_changes = round(100 * mean(own_change), 1)   # percent
)

# ---------------------------------------------------------------
# Exam question 1: omitted variable bias from firm size in column 1
# Sample: firms that report their size (lemp_firmm == 0), so that the
# OVB identity  short - long = beta_size * delta  holds exactly.
#   long:  column 1 + log employment            -> beta_size
#   aux:   log employment on the ownership dummies -> delta_g = mean size of
#          group g minus mean size of PE firms (PE is the omitted base)
# Reported for founder-run firms (the largest gap in Table 2), signed as
# the PE gap: PE minus founder.
# ---------------------------------------------------------------
s <- d[d$lemp_firmm == 0, ]
ovb_short <- lm(as.formula(paste("zmanagement ~", own_terms)), data = s)
ovb_long  <- lm(as.formula(paste("zmanagement ~", own_terms, "+ lemp_firm")), data = s)
ovb_aux   <- lm(as.formula(paste("lemp_firm ~", own_terms)), data = s)
beta_size <- coef(ovb_long)["lemp_firm"]
ovb <- list(
  N           = nobs(ovb_long),
  beta_size   = round(unname(beta_size), 3),
  delta       = round(-unname(coef(ovb_aux)["o_founder"]), 3),       # PE minus founder, log points
  bias        = round(-unname(beta_size * coef(ovb_aux)["o_founder"]), 3),
  gap_short   = round(-unname(coef(ovb_short)["o_founder"]), 3),
  gap_long    = round(-unname(coef(ovb_long)["o_founder"]), 3),
  delta_dispersed = round(-unname(coef(ovb_aux)["o_dispersed"]), 3)  # PE minus dispersed
)
stopifnot(abs((ovb$gap_short - ovb$gap_long) - ovb$bias) < 0.0015)  # identity check

# ---------------------------------------------------------------
# Extension and robustness: read the PS3 output as it is
# ---------------------------------------------------------------
ext <- read.csv("../code/extension_results.csv", check.names = FALSE)
names(ext)[1] <- "label"
ext$id <- sub(" .*", "", ext$label)
ext$label <- sub("^\\S+ ", "", ext$label)

# ---------------------------------------------------------------
# Table 3 of the paper: PE vs all other firms, by area of management
# (same specifications as code/ps3_analysis.R: Table 2 column 3 controls;
#  the two decentralisation outcomes also control for zcount)
# ---------------------------------------------------------------
controls <- paste("cty + sic + lemp_firm + lemp_firmm + lfirmage + lfirmagem + ldegree_t + ldegree_tm +",
                  "analyst + reliability + reliability_miss + i_comptenure + i_comptenure_miss +",
                  "i_seniority + i_seniority_miss + duration + duration_miss")
t3_spec <- c(paste("zallops     ~ o_pe +", controls),
             paste("ztargets    ~ o_pe +", controls),
             paste("zpeople     ~ o_pe +", controls),
             paste("zorg_inputs ~ o_pe + zcount +", controls),
             paste("zorg_demand ~ o_pe + zcount +", controls))
t3_label <- c("Operations and monitoring", "Targets", "People (incentives)",
              "Decentralisation: hiring and investment", "Decentralisation: sales and products")
t3_models <- lapply(t3_spec, function(f) lm(as.formula(f), data = d))
table3 <- lapply(t3_models, function(m) {
  ct <- clustered(m)
  list(b = round(ct["o_pe", 1], 3), se = round(ct["o_pe", 2], 3),
       p = round(ct["o_pe", 4], 3), N = nobs(m))
})
table3 <- list(rows = t3_label,
               b  = sapply(table3, `[[`, "b"),  se = sapply(table3, `[[`, "se"),
               p  = sapply(table3, `[[`, "p"),  N  = sapply(table3, `[[`, "N"))

# ---------------------------------------------------------------
# Write the site data and the check list
# ---------------------------------------------------------------
site <- list(table2 = list(rows = own_label, cols = table2), table3 = table3,
             fig1 = fig1, fig2 = fig2, counts = counts, ovb = ovb,
             extension = ext)
dir.create("../docs", showWarnings = FALSE)
writeLines(c("// Generated by website/export_data.R. Do not edit by hand.",
             paste0("window.SITE_DATA = ", toJSON(site, auto_unbox = TRUE, digits = NA), ";")),
           "../docs/data.js")

sink("check_values.txt")
cat("Table 2 (b, se) for columns 1 / 2 / 3, firm-clustered SE\n")
for (i in seq_along(own)) {
  cat(sprintf("%-12s", sub("o_", "", own[i])),
      paste(sapply(table2, function(t) sprintf("%.3f %.3f", t$b[i], t$se[i])), collapse = " | "), "\n")
}
cat("N:", sapply(table2, `[[`, "N"), "\n")
cat("Adjusted R2:", sprintf("%.3f", sapply(table2, `[[`, "adj_r2")), "\n\n")
cat("Figure 2 raw / adjusted (n)\n")
for (i in seq_along(fig2$group)) cat(sprintf("%-28s %.2f / %.2f (%d)\n",
  fig2$group[i], fig2$raw[i], fig2$adjusted[i], fig2$n[i]))
cat("\nFigure 1 means: PE", fig1$mean_pe, "| all except PE", fig1$mean_other, "\n\n")
cat("Counts\n")
for (k in names(counts)) cat(k, counts[[k]], "\n")
cat("\nTable 3 of the paper: PE coefficient (b, se, p, N), firm-clustered SE\n")
for (i in seq_along(table3$rows)) cat(sprintf("%-42s %.3f %.3f %.3f %d\n",
  table3$rows[i], table3$b[i], table3$se[i], table3$p[i], table3$N[i]))
cat("\nOVB from firm size, PE gap vs founder-run firms (firms reporting size)\n")
for (k in names(ovb)) cat(k, ovb[[k]], "\n")
cat("\nExtension and robustness (from code/extension_results.csv)\n")
print(ext[, c("id", "label", "gap", "se", "p", "ci_low", "ci_high", "N")], row.names = FALSE)
sink()
cat("Wrote ../docs/data.js and check_values.txt\n")
