<?xml version="1.0"?>

<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform">

<xsl:output method="html" indent="yes" />

<xsl:template match="/">

<html>
<head>
<title>Printable Menu - Lolit's Special Bibingka and Puto Bumbong</title>
<style>
body { font-family: Arial, Helvetica, sans-serif; }
.item { border-bottom: 1px solid #ccc; padding: 10px 0; }
.name { font-weight: bold; font-size: 18px; }
.price { float: right; }
.category { font-style: italic; font-size: 13px; }
.description { margin-top: 5px; }
@media print {
	button { display: none; }
}
</style>
</head>
<body>

<h2>Menu</h2>

<xsl:for-each select="menu/item">

<div class="item">

<div>
<xsl:if test="image">
<img src="{image}" alt="{name}" style="max-width:150px; display:block; margin-bottom:5px;" />
</xsl:if>

<span class="name"><xsl:value-of select="name"/></span>
<span class="price">₱<xsl:value-of select="price"/></span>
</div>

<div class="category">
<xsl:text>Category: </xsl:text>
<xsl:value-of select="category"/>
</div>

<div class="description">
<xsl:value-of select="description"/>
</div>

</div>

</xsl:for-each>

</body>
</html>

</xsl:template>
</xsl:stylesheet>