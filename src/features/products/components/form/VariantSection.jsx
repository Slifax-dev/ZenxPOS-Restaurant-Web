// Cards of the saved variants, the variant form, then all of them in a table.
import SubHeader from './SubHeader.jsx'
import VariantCards from './VariantCards.jsx'
import VariantEditor from './VariantEditor.jsx'
import VariantTable from './VariantTable.jsx'

const blank = (variants) => ({
  packSize: '', eanCode: '', costPrice: '', mrp: '', dineInPrice: '', takeAwayPrice: '', vipPrice: '', active: true,
  priority: String(Math.max(0, ...variants.map((variant) => Number(variant.priority))) + 1),
})

export default function VariantSection({ form, unitName, hasUnit, hasTax, selected, onSelect, onDirty, onNeedBasic }) {
  const { variants } = form
  const number = variants.findIndex((variant) => variant.key === selected?.key) + 1

  const save = async (variant) => {
    if (await form.saveVariant(variant)) onSelect(null)
  }

  const remove = (key) => {
    form.removeVariant(key)
    onSelect(null)
  }

  return (
    <>
      {variants.length > 0 && (
        <>
          <SubHeader title="Variants Added" subtitle="Select a variant to edit it, or add a new one" count={variants.length} />
          <VariantCards variants={variants} selected={selected} unitName={unitName} onSelect={onSelect} />
        </>
      )}

      <SubHeader
        title={selected ? `Editing Variant #${number}` : 'New Variant'}
        subtitle={selected ? 'Update the details and press Update Variant' : 'Fill the details and press Save Variant'}
        right={selected && <button type="button" className="product-link" onClick={() => onSelect(null)}>+ Add New Variant</button>}
      />
      {!(hasUnit && hasTax) && (
        <p className="product-hint">
          Select the Unit Type and Tax/GST to enter the variant name and prices.
          <button type="button" className="product-link" onClick={onNeedBasic}>Go to Basic Details</button>
        </p>
      )}
      <VariantEditor
        key={selected?.key ?? `new-${variants.length}`}
        variant={selected ?? blank(variants)}
        others={variants.filter((variant) => variant.key !== selected?.key)}
        unitName={unitName}
        hasUnit={hasUnit}
        hasTax={hasTax}
        productId={form.productId}
        onSave={save}
        onDirty={onDirty}
        onNeedBasic={onNeedBasic}
      />

      {variants.length > 0 && (
        <>
          <SubHeader title="All Variants" count={variants.length} />
          <VariantTable variants={variants} unitName={unitName} onEdit={onSelect} onRemove={form.isEdit ? undefined : remove} />
        </>
      )}
      {form.isEdit && <p className="muted">A variant is saved as soon as you press Save / Update Variant. To stop selling one, mark it In-Active.</p>}
    </>
  )
}
